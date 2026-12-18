import type { AccountOutput } from "@conti/validators/accounts";
import type { CardOutput } from "@conti/validators/cards";
import type { InboxItemSummaryOutput } from "@conti/validators/inbox";
import type { InboxRuleSuggestionOutput } from "@conti/validators/inbox-rules";

import type { TransactionCreateDefaults } from "@/features/transactions/components/transaction-form.validation";

import { getInboxPurchaseDate, getInboxSourceMatch } from "../inbox.presentation";

export function getProcessDefaults(
  item: InboxItemSummaryOutput,
  accounts: AccountOutput[],
  cards: CardOutput[],
  suggestion: InboxRuleSuggestionOutput | null,
): TransactionCreateDefaults {
  const sourceMatch = getInboxSourceMatch(item.sourceAppName, accounts, cards);
  const matchedCardId = sourceMatch?.kind === "card" ? sourceMatch.id : undefined;
  const matchedAccountId = sourceMatch?.kind === "account" ? sourceMatch.id : undefined;
  const fallbackAccountId = accounts.find((candidate) => !candidate.isArchived)?.id;

  return {
    name: item.parsedName ?? "",
    amount: item.parsedAmount === null ? "" : String(item.parsedAmount),
    purchaseDate: getInboxPurchaseDate(item.notificationTimestamp),
    paymentMethod: matchedCardId ? "credit_card" : "pix",
    cardId: matchedCardId,
    accountId: matchedCardId ? undefined : (matchedAccountId ?? fallbackAccountId),
    categoryId: suggestion?.categoryId ?? undefined,
    personId: suggestion?.personId ?? undefined,
  };
}
