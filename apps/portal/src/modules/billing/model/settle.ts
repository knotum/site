/**
 * "Mit Vorkasse verrechnen" on a prepaid block (docs/specs/admin-app.md, Q12 and L11). Client-safe: the server
 * fills the offer at render from the API's block; the browser only sends back the account it was given.
 */
import type { NothingView, WriteView } from "./write";

/** What the confirmation of one prepaid block names and the settle sends. */
export type SettleOffer = Readonly<{
  /** The block's `prepaid_account_id`, as the API sent it: the only thing the settle sends. */
  accountId: string;
  /** The payer the confirmation names. */
  payerName: string;
}>;

/** How a settle ended (`WriteView`), or confirmed with no lesson charged (`NothingView`). */
export type SettleView = WriteView | NothingView;
