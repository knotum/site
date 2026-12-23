/**
 * The dialog "Absage eintragen" (B4, docs/specs/admin-app.md, "A4 and B4" and L6), client-safe: the lesson it
 * starts from, the fields that follow the kind, the API's suggestion and what it shows of the answers. Whether a
 * cancellation is late, billable or "Kulanz" is the API's preview and record (AD-03); nothing here derives it
 * from times.
 */

/** Who cancelled: the contract's `CancellationKind`. */
export const CANCELLATION_KINDS = ["family", "maintainer", "no_show"] as const;
export type CancellationKind = (typeof CANCELLATION_KINDS)[number];

/** How the cancellation came: the contract's `CancellationChannel`. */
export const CANCELLATION_CHANNELS = ["whatsapp", "phone", "email"] as const;
export type CancellationChannel = (typeof CANCELLATION_CHANNELS)[number];

/** "Grund": the contract's `CancellationReason` (A-B29), never free text and never a health value. */
export const CANCELLATION_REASONS = ["emergency", "school", "other"] as const;
export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

/** A lesson's status: the contract's `LessonStatus`. */
export const LESSON_STATUSES = [
  "planned",
  "held",
  "cancelled",
  "not_held",
] as const;
export type LessonStatus = (typeof LESSON_STATUSES)[number];

/** Where a lesson stands with its appointment: the contract's `CalendarState`. */
export const CALENDAR_STATES = [
  "none",
  "in_calendar",
  "changed",
  "vanished",
] as const;
export type CalendarState = (typeof CALENDAR_STATES)[number];

/** The status a cancellation records: `cancelled` (late, or a no-show) or `not_held`. */
export const CANCELLATION_STATUSES = ["cancelled", "not_held"] as const;
export type CancellationStatus = (typeof CANCELLATION_STATUSES)[number];

/** "Abrechnung": "Berechnen" (`billable` true) or "Kulanz" (false); only for status `cancelled`. */
export const BILLINGS = ["bill", "waive"] as const;
export type Billing = (typeof BILLINGS)[number];

/**
 * The fields each kind shows (`billing.md`, "Cancellations"; the spec's B4): "Ich sage ab" is always `not_held` and
 * a no-show always `cancelled`, so only a family's cancellation offers "verspätet" or "rechtzeitig"; a no-show has
 * no time and no channel.
 */
export const KIND_FIELDS: Readonly<
  Record<
    CancellationKind,
    Readonly<{ status?: CancellationStatus; timed: boolean }>
  >
> = {
  family: { timed: true },
  maintainer: { status: "not_held", timed: true },
  no_show: { status: "cancelled", timed: false },
};

/** A cancellation's fields as B4's inputs hold them; `""` where none is set. */
export type CancellationInputs = Readonly<{
  kind: CancellationKind;
  /** `2026-12-07T16:30`, a day and time in Berlin, as a `datetime-local` input holds it */
  cancelledAt: string;
  channel: CancellationChannel | "";
  status: CancellationStatus | "";
  billing: Billing | "";
  reason: CancellationReason | "";
}>;

/**
 * What the calendar import may change of a lesson nobody confirmed, as the page showed it; its duration, which the
 * import changes too, is compared for "Gehalten" only. A write from such a lesson compares it with the lesson first and
 * never sends it (L1). The import cancels, moves or resizes only an untouched lesson; one with a note, an own rate or
 * another time keeps its status, start and duration and gets the mark `changed`.
 */
export type ShownLesson = Readonly<{
  status: LessonStatus;
  calendarState: CalendarState;
  /** The API's instant, compared as one: it may be spelled in another way. */
  startsAt: string;
}>;

/** What B4 needs of a lesson A2 lists, beside the popover's fields. */
export type CancellableLesson = Readonly<{
  subject: string;
  /** "Mo., 07.12.", the lesson's day in Berlin */
  day: string;
  /** "16:00–17:00", its start and end in Berlin */
  time: string;
  shown: ShownLesson;
  /**
   * Whether somebody had confirmed it when the page read it. If not, a write reads the lesson again first, so an
   * outdated page never overwrites a decision, nor decides on what the import changed since.
   */
  confirmed: boolean;
  /**
   * The recorded cancellation, as the `PUT` replaces it all: B4 starts from it. These are stored values, not a
   * preselection (L6). Null without one.
   */
  stored: CancellationInputs | null;
}>;

/** "Abgesagt am" as B4 opens without a recorded cancellation: `""` once the lesson started. */
export type OpeningTime = Readonly<{ cancelledAt: string }>;

/** The inputs of a preview: kind and "Abgesagt am", as B4 holds them. */
export type CancellationPreviewInput = Readonly<{
  lessonId: string;
  kind: CancellationKind;
  cancelledAt: string;
}>;

/** The preview's answer (`POST /billing/lessons/{id}/cancellation/preview`), the API's values as they came. */
export type CancellationPreviewView =
  | Readonly<{
      status: "previewed";
      amountCents: number;
      minutesBefore: number | null;
      notice: "late" | "in_time" | null;
      suggestBillable: boolean | null;
    }>
  | Readonly<{ status: "failed" }>;

/**
 * The preselection from the API's suggestion (Q10, the API's M12): a family's "verspätet" or "rechtzeitig" from
 * the preview's `notice`, the "Abrechnung" from its `suggest_billable`. Undefined where the API suggests nothing
 * (no answer yet, or a family's cancellation without a time).
 */
export function suggestionOf(
  kind: CancellationKind,
  preview: CancellationPreviewView | undefined,
): { status?: CancellationStatus; billing?: Billing } {
  if (preview?.status !== "previewed") return {};
  const status =
    kind === "family"
      ? preview.notice === "late"
        ? "cancelled"
        : preview.notice === "in_time"
          ? "not_held"
          : undefined
      : undefined;
  const billing =
    preview.suggestBillable === null
      ? undefined
      : preview.suggestBillable
        ? "bill"
        : "waive";
  return { status, billing };
}

/** Why B4 flags what is chosen: it does not fit the API's `notice` of the time entered. */
export type CancellationConflict = "late" | "in_time";

/**
 * Whether the status on screen does not fit the preview's `notice`. B4 says so and changes nothing: the maintainer
 * decides. "Kulanz" on a late cancellation is a decision, not a conflict.
 */
export function conflictOf(
  kind: CancellationKind,
  preview: CancellationPreviewView | undefined,
  status: CancellationStatus | "",
): CancellationConflict | undefined {
  const suggested = suggestionOf(kind, preview).status;
  if (suggested === undefined || status === "" || status === suggested) {
    return undefined;
  }
  return suggested === "cancelled" ? "late" : "in_time";
}

/** How far ahead of the start, as the banner words the preview's `minutes_before`. */
export type NoticeSpan = Readonly<{
  unit: "minutes" | "hours" | "days";
  /** The number in German, "21,5" */
  value: string;
  /** The cancellation came after the start (negative minutes). */
  after: boolean;
}>;

const tenths = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

/**
 * The preview's `minutes_before` in the banner's unit: minutes below an hour, hours to one decimal below a day,
 * whole days from there. Cut, never rounded up, so 1439 minutes read "23,9 Stunden", never "24". Formatting the
 * API's minutes, not computing a notice: whether that is late stays the API's `notice`.
 */
export function noticeSpan(minutesBefore: number): NoticeSpan {
  const minutes = Math.abs(minutesBefore);
  const after = minutesBefore < 0;
  if (minutes < 60) return { unit: "minutes", value: String(minutes), after };
  if (minutes < 1440) {
    return {
      unit: "hours",
      value: tenths.format(Math.floor(minutes / 6) / 10),
      after,
    };
  }
  return { unit: "days", value: String(Math.floor(minutes / 1440)), after };
}

/**
 * What B4 shows after "Absage speichern": `recorded` says so, `uncertain` that it is open and `outdated` that the
 * lesson was confirmed or changed first, each until "Schließen", as the row may have left its list meanwhile; a
 * refusal keeps the fields to correct.
 */
export type RecordCancellationState =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "recorded" }>
  | Readonly<{
      status: "refused" | "uncertain" | "outdated";
      message: string;
    }>;
