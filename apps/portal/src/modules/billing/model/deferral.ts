/**
 * The "Zurückstellen" popover and "Jetzt abrechnen" (docs/specs/admin-app.md, A2 and L7). Client-safe: the server
 * fills the offer at render, from the API's block and the Berlin day on the server; the browser only sends back the
 * day of the choice it was given and never reads its own clock.
 */

/** The popover's fixed choices; "Datum wählen" is the date field below them. */
export type DeferralChoice = "nextLesson" | "endOfWeek" | "endOfMonth";

/** One choice the popover offers: the day sent as `until` and that day as shown. */
export type DeferralOption = Readonly<{
  choice: DeferralChoice;
  /** "2026-12-13", sent as is. For "Nächster Termin" the block's `until_next_lesson`, as the API sent it. */
  until: string;
  /** "So., 13.12." */
  day: string;
}>;

/** What the popover of one block offers; a block without a payer gets none. */
export type DeferralOffer = Readonly<{
  /** The payer's party: the deferral is the payer's (`PUT /billing/parties/{party_id}/deferral`). */
  partyId: string;
  /** Only choices whose day is after today in Berlin; "Nächster Termin" only while the API sends its day. */
  options: readonly DeferralOption[];
  /** Tomorrow in Berlin: the earliest day the date field takes. */
  earliest: string;
}>;

/**
 * How a deferral or "Jetzt abrechnen" ended: `done` once the API confirmed it (the page is read again); `refused`
 * with the message of the API's code, nothing changed; `open` when the answer leaves it open (the page is read
 * again, never retried).
 */
export type DeferralView =
  | Readonly<{ status: "done" }>
  | Readonly<{ status: "refused" | "open"; message: string }>;
