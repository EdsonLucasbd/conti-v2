import type { RecurringTransactionsReportOutput } from "@conti/validators/recurring-transactions";
import type { TransactionOutput } from "@conti/validators/transactions";
import { requestApi } from "@/lib/api-client";

export function getRecurringTransactionsReport(type: "income" | "expense") {
  return requestApi<RecurringTransactionsReportOutput>(
    `/recurring-transactions/report?${new URLSearchParams({ type })}`,
  );
}

export function getRecurringTransactionOccurrence(id: string, occurrenceDate: string) {
  return requestApi<TransactionOutput>(
    `/transactions/recurring-rules/${id}/occurrence?${new URLSearchParams({ occurrenceDate })}`,
  );
}
