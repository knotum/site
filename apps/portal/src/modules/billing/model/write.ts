/**
 * How a write of A2 ended on screen (a deferral, L7; a settle, L11). Client-safe. `done` once the API confirmed it
 * (the page is read again); `refused` with the message of the API's code, nothing changed; `open` when the answer
 * leaves it open (the page is read again, never retried).
 */
export type WriteView =
  | Readonly<{ status: "done" }>
  | Readonly<{ status: "refused" | "open"; message: string }>;

/**
 * A write the API confirmed that changed nothing (a settle that charged no lesson, L11): the page is read again,
 * and the message says so.
 */
export type NothingView = Readonly<{ status: "nothing"; message: string }>;
