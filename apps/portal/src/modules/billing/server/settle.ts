import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";

import type { PayerBlock } from "../model/blocks";
import type { SettleOffer } from "../model/settle";
import { sortOut, type WriteOutcome } from "./writes";

/**
 * What "Mit Vorkasse verrechnen" offers on `block` (docs/specs/admin-app.md, Q12 and L11): only a block on route
 * `prepaid` that names its credit account (`prepaid_account_id`) and its payer; every other block gets nothing, as
 * a settle charges the account, never an invoice.
 */
export function settleOffer(block: PayerBlock): SettleOffer | null {
  if (
    block.route !== "prepaid" ||
    block.prepaidAccountId === null ||
    block.payerName === null
  ) {
    return null;
  }
  return { accountId: block.prepaidAccountId, payerName: block.payerName };
}

/** How a settle ended: confirmed with the lessons the API charged, for its log line. */
export type SettleOutcome = WriteOutcome<{ lessonIds: readonly string[] }>;

/** The fields of the API's `PrepaidSettlementResponse` a settle is checked against. */
const Settlement = z.object({
  id: z.guid(),
  charged_lesson_ids: z.array(z.guid()),
});

/**
 * "Mit Vorkasse verrechnen": one `POST /billing/prepaid-accounts/{account_id}/settle` with the account in the
 * path and no body. The API charges every open lesson in the account's window and may leave a negative balance;
 * its answer must name that account, and its charged lessons must be ids, else it is off the contract (uncertain).
 * The site reads only the lessons it charged, for the log, and computes nothing from the balance (AD-03).
 */
export const settleWrite = (
  api: KnotumApiClient,
  accountId: string,
): Promise<SettleOutcome> =>
  sortOut(
    () =>
      api.POST("/api/v1/billing/prepaid-accounts/{account_id}/settle", {
        params: { path: { account_id: accountId } },
      }),
    (data) => {
      const settled = Settlement.safeParse(data);
      return settled.success && settled.data.id === accountId
        ? { lessonIds: settled.data.charged_lesson_ids }
        : null;
    },
  );
