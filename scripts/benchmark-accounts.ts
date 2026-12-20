import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import {
  calculateAccountCashFlow,
  calculateAccountPeriodSummary,
} from "../packages/domain/src/accounts";
import { toCents } from "../packages/domain/src/money";

const sizes = [10_000, 50_000, 100_000];
const repetitions = 5;

for (const size of sizes) {
  const postings = Array.from({ length: size }, (_, index) => {
    const period = index % 3 === 0 ? "2026-08" : "2026-09";
    return {
      period,
      date: `${period}-${String((index % 28) + 1).padStart(2, "0")}`,
      amount: ((index % 2 ? -1 : 1) * ((index % 100_000) + 1)) / 100,
      includeInSummary: index % 101 !== 0,
    };
  });
  const expected = postings.reduce((sum, posting) => sum + toCents(posting.amount), 0);
  const timings: number[] = [];
  for (let run = 0; run < repetitions; run++) {
    const started = performance.now();
    const summary = calculateAccountPeriodSummary({ period: "2026-09", postings });
    const flow = calculateAccountCashFlow({
      period: "2026-09",
      historyEndPeriod: "2026-09",
      postings,
    });
    timings.push(performance.now() - started);
    assert.equal(toCents(summary.balance), expected);
    assert.equal(toCents(flow.daily.at(-1)?.balance ?? 0), expected);
  }
  timings.sort((a, b) => a - b);
  process.stdout.write(
    `${size} lançamentos: mediana de ${timings[Math.floor(repetitions / 2)]?.toFixed(2)} ms\n`,
  );
}
