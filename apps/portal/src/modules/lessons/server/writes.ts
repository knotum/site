import "server-only";

import { KnotumApiError, type KnotumApiClient } from "@knotum/api-client";

/** How one write ended, with what the log and the row's message need. */
export type WriteOutcome =
  | { result: "confirmed" }
  | { result: "refused"; code: string; status: number }
  | {
      result: "uncertain";
      status?: number;
      cause?: string;
      requestId?: string;
    };

type Answer = Promise<{
  error?: { code: string };
  response: Response;
}>;

/**
 * Sends one write and sorts its answer. A server error or no usable answer (a timeout, a broken connection, an
 * answer off the contract) is `uncertain`: the write may have happened, so it is never retried blindly and the
 * list is read again (docs/specs/admin-app.md, Rules of the arc).
 */
async function send(write: () => Answer): Promise<WriteOutcome> {
  try {
    const { error, response } = await write();
    if (response.ok) return { result: "confirmed" };
    if (response.status >= 500 || !error) {
      return { result: "uncertain", status: response.status };
    }
    return { result: "refused", code: error.code, status: response.status };
  } catch (error) {
    if (!(error instanceof KnotumApiError)) throw error;
    return {
      result: "uncertain",
      cause: error.reason,
      requestId: error.requestId,
    };
  }
}

const lesson = (lessonId: string) => ({ path: { lesson_id: lessonId } });

/**
 * The three outcomes of a not-confirmed row (docs/specs/admin-app.md, L1), one API operation each; every one
 * confirms the lesson (`billing.md` decision AA).
 */
export const lessonWrites = {
  /** "Gehalten": one `PATCH` with the status and the minutes only. */
  held: (api: KnotumApiClient, lessonId: string, minutes: number) =>
    send(() =>
      api.PATCH("/api/v1/billing/lessons/{lesson_id}", {
        params: lesson(lessonId),
        body: { status: "held", minutes },
      }),
    ),
  /** "Ausgefallen": one `PATCH` with the status only; a `not_held` lesson costs nothing. */
  notHeld: (api: KnotumApiClient, lessonId: string) =>
    send(() =>
      api.PATCH("/api/v1/billing/lessons/{lesson_id}", {
        params: lesson(lessonId),
        body: { status: "not_held" },
      }),
    ),
  /**
   * "Absage < 24 h": the family's late cancellation, billed, without a time (AD-16, `billing.md` decision AC).
   */
  lateCancellation: (api: KnotumApiClient, lessonId: string) =>
    send(() =>
      api.PUT("/api/v1/billing/lessons/{lesson_id}/cancellation", {
        params: lesson(lessonId),
        body: { kind: "family", status: "cancelled", billable: true },
      }),
    ),
};
