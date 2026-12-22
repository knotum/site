/**
 * The stub's settle of a credit account (docs/specs/admin-app.md, L11; the API's SFP-1b):
 * `POST /billing/prepaid-accounts/{account_id}/settle` charges every open lesson of the account's `prepaid` block to
 * it, for one login only: `server.ts` keeps the balances per login, and the settle charges the login's own copies of
 * the lessons (`blocks.ts`), priced as its updates left them, so the block leaves "Bereit" there and every other
 * login still sees the fixtures.
 *
 * The balance may go negative, as in the API, which never refuses a settle for lack of credit (the Fischer
 * family's account). The refusal a portal cannot provoke (`prepaid_account_not_found`, a server error) is reached
 * through `POST /__stub/settle-outcome`, a stub-only switch that answers the login's next settle with the outcome
 * named. Synthetic data only.
 */
import type { components } from "../src/schema.ts";
import { leaveBlock, openLessons, type LoginBooks } from "./blocks.ts";
import { prepaidAccounts, stubRate } from "./fixtures.ts";
import type { StubAnswer } from "./invoice-check.ts";

type PrepaidAccount = components["schemas"]["PrepaidAccountResponse"];
type Settlement = components["schemas"]["PrepaidSettlementResponse"];

/** What the next settle answers instead of its own answer. */
export const SETTLE_OUTCOMES = [
  "prepaid_account_not_found",
  /** A 503 that stores nothing: for the site, an outcome left open. */
  "server_error",
] as const;
export type SettleOutcome = (typeof SETTLE_OUTCOMES)[number];

/** One login's credit accounts: account -> its balance in cents; accounts not listed keep the fixtures'. */
export interface PrepaidState {
  balances: Map<string, number>;
  next?: SettleOutcome;
}

export const newPrepaidState = (): PrepaidState => ({ balances: new Map() });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const error = (status: number, code: string): StubAnswer => ({
  status,
  body: { code, detail: `stub: ${code}` },
});

/** The answer the switch forced, once; undefined when none is set. */
function forced(state: PrepaidState): StubAnswer | undefined {
  const outcome = state.next;
  delete state.next;
  switch (outcome) {
    case undefined:
      return undefined;
    case "prepaid_account_not_found":
      return error(404, outcome);
    case "server_error":
      return error(503, "service_unavailable");
  }
}

/**
 * The balance in hours at the stub's rate, as the API's `hours_left`: whole quarter hours rounded down, and
 * none for a negative balance, whose debt is `balance_cents`, in euros.
 */
const hoursLeft = (balance: number) =>
  balance < 0 ? null : String(Math.floor(balance / (stubRate / 4)) / 4);

/** A credit account with the balance one login's settles left (`GET /billing/prepaid-accounts/{id}`), if there is one. */
export function accountOf(
  prepaid: PrepaidState,
  accountId: string,
): PrepaidAccount | undefined {
  const account = Object.values(prepaidAccounts).find(
    (candidate) => candidate.id === accountId,
  );
  if (!account) return undefined;
  const balance = prepaid.balances.get(accountId) ?? account.balance_cents;
  return {
    ...account,
    students: [...account.students],
    balance_cents: balance,
    low_credit: balance <= stubRate,
    hours_left: hoursLeft(balance),
  };
}

/**
 * `POST /billing/prepaid-accounts/{account_id}/settle`: the open lessons of the account's `prepaid` blocks, as this
 * login lists them, charged to it, by start; a second settle charges none.
 */
export function settlePrepaid(
  prepaid: PrepaidState,
  books: LoginBooks,
  accountId: string,
): StubAnswer {
  if (!UUID.test(accountId)) return error(422, "validation_error");
  const answer = forced(prepaid);
  if (answer) return answer;
  const account = accountOf(prepaid, accountId);
  if (!account) return error(404, "prepaid_account_not_found");
  const settled = new Set(
    books.blocks
      .filter(
        (block) =>
          block.route === "prepaid" && block.prepaid_account_id === accountId,
      )
      .flatMap((block) => block.lesson_ids),
  );
  const charged = openLessons(books).filter(({ id }) => settled.has(id));
  let balance = account.balance_cents;
  for (const lesson of charged) {
    leaveBlock(books, lesson);
    lesson.prepaid_account_id = accountId;
    balance -= lesson.amount_cents;
  }
  prepaid.balances.set(accountId, balance);
  return {
    status: 200,
    body: {
      ...accountOf(prepaid, accountId)!,
      charged_lesson_ids: charged.map(({ id }) => id),
    } satisfies Settlement,
  };
}
