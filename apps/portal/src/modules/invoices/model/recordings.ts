/**
 * A3's recordings (docs/specs/admin-app.md, A3, Actions per state; I3): what each state offers and what a recording
 * answers. Client-safe: the aside offers them, the server action sends them; the API decides every state and
 * amount (AD-03).
 */
import {
  UNKNOWN_CODE,
  type DisplayState,
  type InvoiceFlag,
  type Mark,
} from "./invoices";

/** A recording of A3's aside, each one API operation. */
export type Recording =
  "refresh" | "discard" | "markCancelled" | "reconcile" | "acceptSevdeskAmount";

/**
 * Which invoice offers which recording (A3, Actions per state), in one order for every state: by its display
 * state, or by a flag the API sets. "Senden" and "PDF" come with I4 and the API's SF6-7; "In sevDesk öffnen" is
 * `SEVDESK_LINK_STATES`.
 */
export const RECORDINGS: Readonly<
  Record<
    Recording,
    Readonly<{ states?: readonly DisplayState[]; flag?: InvoiceFlag }>
  >
> = {
  refresh: {
    states: ["draft", "open", "overdue", "partly_paid", "needs_check"],
  },
  // A draft deleted in sevDesk; the API checks sevDesk itself and refuses one that still exists.
  discard: { states: ["draft"] },
  // A Storno made in sevDesk; the API refuses an invoice without one.
  markCancelled: {
    states: ["open", "overdue", "partly_paid", "needs_check"],
  },
  reconcile: { states: ["pending", "unknown"] },
  // An issued top-up whose credit differs from sevDesk's sum (SFP-2b), in whatever payment state.
  acceptSevdeskAmount: { flag: "sevdeskAmountDiffers" },
};

/** The recordings an invoice offers, by the API's state and flags as they came. */
export function recordingsFor(invoice: {
  state: Mark<DisplayState>;
  flags: readonly InvoiceFlag[];
}): Recording[] {
  const { state, flags } = invoice;
  return (Object.keys(RECORDINGS) as Recording[]).filter((recording) => {
    const { states, flag } = RECORDINGS[recording];
    return (
      (states !== undefined &&
        state !== UNKNOWN_CODE &&
        states.includes(state)) ||
      (flag !== undefined && flags.includes(flag))
    );
  });
}

/** What the end of an invoice means for what it billed: a key of the sentences in `content/`. */
export type Consequence = "lessonsOpen" | "creditVoided" | "noCredit";

/**
 * By the state and kind the API answered a recording with (the contract's `discard`, `mark-cancelled` and
 * `reconcile`): an invoice discarded, cancelled or failed opens its lessons again. A top-up has none: only an issued
 * one carries credit, which its Storno voids. Undefined while the invoice stands, or for a kind the site does not know.
 */
export function consequenceOf(invoice: {
  state: string;
  kind: string;
}): Consequence | undefined {
  const { state, kind } = invoice;
  if (!["discarded", "cancelled", "failed"].includes(state)) return undefined;
  if (kind === "lessons") return "lessonsOpen";
  if (kind !== "topup") return undefined;
  return state === "cancelled" ? "creditVoided" : "noCredit";
}

/** What a refresh found to differ from what the knotum API sent: a key of the labels in `content/`. */
export type Difference = "sum" | "positions";

/** A sevDesk draft a reconcile could not decide on, as the API lists it. */
export type Candidate = Readonly<{
  /** sevDesk's id, for the link into sevDesk. */
  sevdeskId: string;
  /** sevDesk's number; null when it has none. */
  number: string | null;
  /** The gross sum sevDesk reports (`sumGross`), in cents; null when it reports none. */
  totalCents: number | null;
  /** When sevDesk created it, "Di., 08.12., 17:58" in Berlin; null when it reports no time. */
  createdAt: string | null;
}>;

/** What the page shows after a recording. */
export type RecordingState =
  /** The API took it: its answer, and the page is read again. */
  | Readonly<{
      status: "done";
      recording: Exclude<Recording, "reconcile">;
      /** A refresh's `differences`; empty for every other recording. */
      differences: readonly Difference[];
      consequence?: Consequence;
    }>
  /** A refresh found the invoice missing in sevDesk: the API flags it, and the aside says what settles it. */
  | Readonly<{ status: "missing" }>
  /** A reconcile's answer: the invoice now `created` or `failed`, or as it was with the drafts it lists. */
  | Readonly<{
      status: "reconciled";
      outcome: "created" | "failed" | "undecided";
      candidates: readonly Candidate[];
      consequence?: Consequence;
    }>
  /** The API refused it, by its code: nothing changed. */
  | Readonly<{ status: "refused"; code: string; message: string }>
  /** No sure answer (a timeout, a server error, an answer off the contract): the page is read again, never retried. */
  | Readonly<{ status: "uncertain"; message: string }>;
