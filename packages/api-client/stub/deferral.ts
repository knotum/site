/**
 * The stub's deferral (docs/specs/admin-app.md, L7; the API's SF5-6): `PUT` and `DELETE
 * /billing/parties/{party_id}/deferral` over one login's `DeferralState`, which `server.ts` keeps per login, so a
 * deferred block moves to "Zurückgestellt" for that login only and every other login still sees the fixtures.
 *
 * "Today" is the Berlin day of the stub's clock, as the API's is its own: `until` must be after it
 * (`deferral_not_after_today`), and a block's `until_next_lesson` is at the earliest tomorrow, so the portal, on
 * the same machine, offers what the stub takes. The refusals a portal cannot provoke (`party_not_found`, a server
 * error) are reached through `POST /__stub/deferral-outcome`, a stub-only switch that answers the login's next
 * deferral write with the outcome named. Synthetic data only.
 */
import type { components } from "../src/schema.ts";
import { payerBlocks } from "./fixtures.ts";
import type { StubAnswer } from "./invoice-check.ts";

type PayerBlock = components["schemas"]["PayerBlockResponse"];

/** What the next deferral write answers instead of its own answer. */
export const DEFERRAL_OUTCOMES = [
  "deferral_not_after_today",
  "party_not_found",
  /** A 503 that stores nothing: for the site, an outcome left open. */
  "server_error",
] as const;
export type DeferralOutcome = (typeof DEFERRAL_OUTCOMES)[number];

/** One login's deferrals: party -> its `until`, or null once released; parties not listed keep the fixtures'. */
export interface DeferralState {
  until: Map<string, string | null>;
  next?: DeferralOutcome;
}

export const newDeferralState = (): DeferralState => ({ until: new Map() });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const berlinDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
});

/** The Berlin day after the stub's today, "2026-12-09". */
function tomorrow(): string {
  const today = berlinDay.format(Date.now());
  const next = new Date(`${today}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

/** The payers of the fixtures' blocks: a party the stub does not know is `party_not_found`. */
const knownParties = new Set(
  Object.values(payerBlocks).flatMap((block) =>
    block.payer_id === null ? [] : [block.payer_id],
  ),
);

/**
 * The blocks as one login sees them: a party's deferral put or released by this login replaces the fixtures'; an
 * `invoice` block is `deferred` while it lasts, else `blocked` with a blocker or `ready`; `manual` and `prepaid`
 * blocks stay `blocked` and only show the day. `until_next_lesson` is at the earliest tomorrow, as in the API.
 */
export function withDeferrals(
  blocks: PayerBlock[],
  state: DeferralState,
): PayerBlock[] {
  const earliest = tomorrow();
  return blocks.map((block) => {
    const until_next_lesson =
      block.until_next_lesson === null || block.until_next_lesson > earliest
        ? block.until_next_lesson
        : earliest;
    if (block.payer_id === null || !state.until.has(block.payer_id)) {
      return { ...block, until_next_lesson };
    }
    const deferred_until = state.until.get(block.payer_id)!;
    const invoiceState =
      deferred_until !== null
        ? "deferred"
        : block.blockers.length > 0
          ? "blocked"
          : "ready";
    return {
      ...block,
      until_next_lesson,
      deferred_until,
      state: block.route === "invoice" ? invoiceState : block.state,
    };
  });
}

const error = (status: number, code: string): StubAnswer => ({
  status,
  body: { code, detail: `stub: ${code}` },
});

/** The answer the switch forced, once; undefined when none is set. */
function forced(state: DeferralState): StubAnswer | undefined {
  const outcome = state.next;
  delete state.next;
  switch (outcome) {
    case undefined:
      return undefined;
    case "deferral_not_after_today":
      return error(422, outcome);
    case "party_not_found":
      return error(404, outcome);
    case "server_error":
      return error(503, "service_unavailable");
  }
}

/** `PUT /billing/parties/{party_id}/deferral`: the party's block deferred until `until`, for this login. */
export function putDeferral(
  state: DeferralState,
  partyId: string,
  body: unknown,
): StubAnswer {
  const until = (body as { until?: unknown } | null)?.until;
  if (
    !UUID.test(partyId) ||
    typeof until !== "string" ||
    !DAY.test(until) ||
    Number.isNaN(Date.parse(until))
  ) {
    return error(422, "validation_error");
  }
  const answer = forced(state);
  if (answer) return answer;
  if (!knownParties.has(partyId)) return error(404, "party_not_found");
  if (until < tomorrow()) return error(422, "deferral_not_after_today");
  state.until.set(partyId, until);
  const now = new Date().toISOString();
  return {
    status: 200,
    body: {
      party_id: partyId,
      until,
      created_at: now,
      updated_at: now,
    } satisfies components["schemas"]["DeferralResponse"],
  };
}

/** `DELETE /billing/parties/{party_id}/deferral` ("Jetzt abrechnen"): 204 also for a party without one. */
export function deleteDeferral(
  state: DeferralState,
  partyId: string,
): StubAnswer {
  if (!UUID.test(partyId)) return error(422, "validation_error");
  const answer = forced(state);
  if (answer) return answer;
  if (!knownParties.has(partyId)) return error(404, "party_not_found");
  state.until.set(partyId, null);
  return { status: 204, body: undefined };
}
