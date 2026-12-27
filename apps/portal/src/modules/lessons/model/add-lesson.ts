/**
 * The dialog "Termin eintragen" (A4, docs/specs/admin-app.md, "A4 and B4" and L3), client-safe: what it offers,
 * what it asks the API for and what it shows of the answers. Every amount and name comes from the API (AD-03).
 */

/** A student to choose, by full name. */
export type StudentOption = Readonly<{ id: string; name: string }>;

/** What the dialog offers: the CRM's students and the subject labels the API bills (`GET /billing/subjects`). */
export type AddLessonOptions = Readonly<{
  students: readonly StudentOption[];
  subjects: readonly string[];
}>;

/** The duration chips of the mockup, in minutes; any other quarter hour goes into the field beside them. */
export const DURATION_CHIPS: readonly number[] = [30, 45, 60, 90];

/** The chip the dialog starts with: the one the mockup shows chosen. */
export const DEFAULT_MINUTES = 60;

/** The inputs a quote depends on, as the form holds them; the server turns them into the API's request. */
export type QuoteInput = Readonly<{
  studentId: string;
  /** `2026-12-08`, the date input's value, a day in Berlin */
  date: string;
  /** `15:30`, the time input's value, in Berlin */
  time: string;
  minutes: string;
  /** The own rate in euros per hour as typed (`40` or `40,50`); empty for the student's rate or the default. */
  rate: string;
  /** The lesson an edit would change, with its own rate as the popover opened it; absent for a lesson not yet added. */
  lesson?: Readonly<{ id: string; rate: string }>;
}>;

/**
 * The quote's answer as the dialog shows it (`POST /billing/lessons/quote`): the amount, the payer's name and whether
 * it can be held come from the API. The portal server checks the start when the quote arrives. A refused rate says
 * why, and `message` why the API refuses the edit itself. `invalid` inputs were never asked for.
 */
export type QuoteView =
  | Readonly<{
      status: "quoted";
      amountCents: number;
      payerName: string | null;
      holdable: boolean;
      started: boolean;
    }>
  | Readonly<{ status: "failed"; rateMessage?: string; message?: string }>
  | Readonly<{ status: "invalid" }>;

/** Who pays, as `GET /billing/students/{id}/payer` says: only whether several parties do (a mark). */
export type PayerView = Readonly<{ ambiguous: boolean }>;

/**
 * What the dialog shows after "Eintragen": `created` closes it (the page is read again); any other answer keeps it
 * open with its message, and nothing claims success.
 */
export type AddLessonState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "created" }>
  | Readonly<{ status: "refused" | "uncertain"; message: string }>;
