/**
 * How a write of A2 ended on screen (a deferral, L7; a settle, L11). Client-safe. `done` once the API confirmed it
 * (the page is read again); `refused` with the message of the API's code, nothing changed; `open` when the answer
 * leaves it open (the page is read again, never retried).
 */
export type WriteView =
  | Readonly<{ status: "done" }>
  | Readonly<{ status: "refused" | "open"; message: string }>;
