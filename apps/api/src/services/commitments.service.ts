import type { CategoryTrendRecurringRule } from "@conti/domain/category-trends";
import {
  type CommitmentDebtAgreement,
  type CommitmentSingleEntry,
  calculateCommitmentProjection,
  calculateCommitments,
  countCommitmentMonths,
} from "@conti/domain/commitments";
import type { InstallmentReportRow } from "@conti/domain/installments";
import { addMonthsToPeriod, getPeriodEndDate } from "@conti/domain/transactions";
import type { CommitmentsOutput, ListCommitmentsQuery } from "@conti/validators/commitments";

export type CommitmentsRepository = {
  listInstallmentRowsForUser(userId: string): Promise<InstallmentReportRow[]>;
  listRecurringRulesForUser(userId: string, periodEnd: Date): Promise<CategoryTrendRecurringRule[]>;
  listSingleEntriesForUser(
    userId: string,
    startPeriod: string,
    endPeriod: string,
  ): Promise<CommitmentSingleEntry[]>;
  listDebtAgreementsForUser?(userId: string): Promise<CommitmentDebtAgreement[]>;
};

type ListAccountsForProjection = (
  userId: string,
  period: string,
) => Promise<Array<{ excludeFromBalance: boolean; summary: { balance: number } }>>;

export function createCommitmentsService(
  repository: CommitmentsRepository,
  listAccounts: ListAccountsForProjection,
) {
  return {
    async list(userId: string, query: ListCommitmentsQuery): Promise<CommitmentsOutput> {
      const { startPeriod, endPeriod } = query;
      const [installmentRows, recurringRules, singleEntries, debtAgreements, accounts] =
        await Promise.all([
          repository.listInstallmentRowsForUser(userId),
          repository.listRecurringRulesForUser(userId, getPeriodEndDate(endPeriod)),
          repository.listSingleEntriesForUser(userId, startPeriod, endPeriod),
          repository.listDebtAgreementsForUser?.(userId) ?? Promise.resolve([]),
          listAccounts(userId, addMonthsToPeriod(startPeriod, -1)),
        ]);
      const report = calculateCommitments({
        period: startPeriod,
        months: countCommitmentMonths(startPeriod, endPeriod),
        installmentRows,
        recurringRules,
        singleEntries,
        debtAgreements,
      });
      const openingBalance =
        accounts
          .filter((account) => !account.excludeFromBalance)
          .reduce((cents, account) => cents + Math.round(account.summary.balance * 100), 0) / 100;
      return {
        ...report,
        projection: calculateCommitmentProjection(report.months, openingBalance),
      };
    },
  };
}

export type CommitmentsService = ReturnType<typeof createCommitmentsService>;
