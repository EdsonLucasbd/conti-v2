import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { withIntegrationDatabase } from "../apps/api/src/test-support/integration-database";

// The test helper creates and removes a dedicated database.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (
  !testDatabaseUrl ||
  !["localhost", "127.0.0.1", "[::1]"].includes(new URL(testDatabaseUrl).hostname)
) {
  throw new Error(
    "Set TEST_DATABASE_URL to a local PostgreSQL instance before running this benchmark.",
  );
}

await withIntegrationDatabase(async () => {
  const { db, pool, user, people, financialAccounts, transactions } = await import(
    "../packages/db/src/index"
  );
  const { accountsRepository } = await import("../apps/api/src/repositories/accounts.repository");
  const { createAccountsService } = await import("../apps/api/src/services/accounts.service");
  const [owner] = await db
    .insert(user)
    .values({ name: "Benchmark", email: "benchmark@example.test" })
    .returning();
  const [person] = await db
    .insert(people)
    .values({ userId: owner.id, name: "Titular", role: "admin" })
    .returning();
  const [account] = await db
    .insert(financialAccounts)
    .values({
      userId: owner.id,
      name: "Conta de teste",
      type: "checking",
    })
    .returning();
  const service = createAccountsService(accountsRepository);
  let queries = 0;
  const originalQuery = pool.query.bind(pool);
  Object.defineProperty(pool, "query", {
    configurable: true,
    value: (...args: unknown[]) => {
      queries++;
      return Reflect.apply(originalQuery, pool, args);
    },
  });

  let inserted = 0;
  for (const size of [10_000, 50_000, 100_000]) {
    while (inserted < size) {
      const count = Math.min(1000, size - inserted);
      await db.insert(transactions).values(
        Array.from({ length: count }, (_, index) => ({
          userId: owner.id,
          personId: person.id,
          accountId: account.id,
          type: "income" as const,
          paymentMethod: "pix" as const,
          name: `Movimento ${inserted + index}`,
          amount: "1.00",
          purchaseDate: new Date("2026-09-10T00:00:00Z"),
          period: "2026-09",
          isSettled: true,
        })),
      );
      inserted += count;
    }
    const times: number[] = [];
    const counts: number[] = [];
    for (let run = 0; run < 3; run++) {
      queries = 0;
      const start = performance.now();
      const accounts = await service.list(owner.id, "2026-09");
      const flow = await service.cashFlow(account.id, owner.id, "2026-09");
      times.push(performance.now() - start);
      counts.push(queries);
      assert.equal(accounts[0]?.summary.balance, size);
      assert.equal(flow.daily.at(-1)?.balance, size);
    }
    times.sort((a, b) => a - b);
    process.stdout.write(
      `${size} lançamentos: ${times[1]?.toFixed(2)} ms, ${counts.join("/")} consultas\n`,
    );
  }
});
