import "server-only";

import { ask } from "./invoice-check";

/**
 * How a write of A2 ended (a deferral, L7; a settle, L11), with what its `[admin]` line needs: confirmed with what
 * the API's answer tells, refused with the API's code, or uncertain with the failure's status, cause or request id.
 */
export type WriteOutcome<Confirmed extends object = object> = Readonly<
  | ({ result: "confirmed" } & Confirmed)
  | { result: "refused"; code: string; status: number }
  | { result: "uncertain"; status?: number; cause?: string; requestId?: string }
>;

/**
 * Sorts a write's answer: a 2xx that `confirmed` accepts (it returns what the answer tells, else null) is
 * confirmed; a 4xx with the API's code is refused, which changes nothing; a server error, a body off the contract
 * or no answer at all is uncertain, as the write may have happened, so it is never retried and the page is read
 * again (docs/specs/admin-app.md, Rules of the arc).
 */
export async function sortOut<Confirmed extends object = object>(
  call: () => Promise<{ data?: unknown; error?: unknown; response: Response }>,
  confirmed: (data: unknown) => Confirmed | null,
): Promise<WriteOutcome<Confirmed>> {
  const answer = await ask(call);
  if (!answer.answered) {
    return {
      result: "uncertain",
      cause: answer.cause,
      requestId: answer.requestId,
    };
  }
  const { status, code, data } = answer;
  if (status >= 200 && status < 300) {
    const told = confirmed(data);
    return told === null
      ? { result: "uncertain", status, cause: "off_contract" }
      : { result: "confirmed", ...told };
  }
  if (status >= 500 || code === undefined)
    return { result: "uncertain", status };
  return { result: "refused", code, status };
}
