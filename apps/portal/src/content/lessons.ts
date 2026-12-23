/** `held` on a lesson that starts more than 30 minutes ahead (SF2-8), ticked in L1's row or in A4. */
const lessonNotStarted =
  "Dieser Termin hat noch nicht begonnen. Als gehalten abhaken geht erst kurz vor Beginn.";

/**
 * Settled to a credit account that is closed: the API freezes the charge (`prepaid_account_closed`) and still takes
 * what leaves it as it is, such as a note or another time on the same day.
 */
const lessonSettled =
  "Dieser Termin ist mit einem abgeschlossenen Vorkasse-Konto verrechnet. Diese Änderung ist nicht mehr möglich.";

/** Somebody confirmed the lesson since the page showed it as not confirmed: nothing was sent. */
const lessonOutdated =
  "Dieser Termin wurde inzwischen schon bestätigt. Nichts geändert. Die Seite ist neu geladen.";

/** Its status, its calendar mark or its start is no longer what the page showed, as after a calendar import. */
const lessonChanged =
  "Dieser Termin wurde inzwischen geändert. Nichts gespeichert. Die Seite ist neu geladen.";

/** Its duration is no longer what the page showed, and the write would overwrite or bill it: nothing was sent. */
const lessonMinutesChanged =
  "Die Dauer dieses Termins wurde inzwischen geändert. Nichts gespeichert. Die Seite ist neu geladen.";

/** The read before a write of such a lesson failed: nothing was sent either. */
const lessonUnchecked =
  "Der Termin konnte nicht geprüft werden. Nichts gespeichert. Bitte versuch es noch einmal.";

/**
 * The region "Noch nicht bestätigt" of A2 (docs/specs/admin-app.md, A2 and L1): lessons nobody confirmed, from 30
 * minutes before their start, their marks, the three outcomes and a message per error code the writes meet (Error codes).
 */
export const notConfirmed = {
  title: "Noch nicht bestätigt",
  /** The count's name for screen readers; the count itself is the API's `total`. */
  count: "{count} nicht bestätigt",
  /** The duration chips of a row; the lesson's own minutes carry the unit. */
  duration: "Dauer",
  minutes: "{minutes} Min.",
  outcome: "Ergebnis",
  outcomes: {
    held: "Gehalten",
    lateCancellation: "Absage < 24 h",
    notHeld: "Ausgefallen",
  },
  marks: {
    /** A `cancelled` lesson the calendar import made from "Abgesagt". */
    cancelled: "Abgesagt",
    vanished: "Nicht mehr im Kalender",
    changed: "Im Kalender geändert",
  },
  /**
   * By the API's error `code`, never its `detail`; a code without a message shows `failed`, or `unchecked` when the
   * read before the write failed.
   */
  errors: {
    lesson_charged:
      "Dieser Termin steht schon auf einer Rechnung und lässt sich nicht mehr ändern.",
    lesson_not_found: "Diesen Termin gibt es nicht mehr.",
    lesson_not_started: lessonNotStarted,
    prepaid_account_closed: lessonSettled,
    validation_error: "Die API hat diese Angaben nicht angenommen.",
  } as Readonly<Record<string, string>>,
  failed: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  outdated: lessonOutdated,
  changed: lessonChanged,
  minutesChanged: lessonMinutesChanged,
  unchecked: lessonUnchecked,
  /** A timeout, a broken answer or a server error: the write may have happened, and the list may not have loaded. */
  uncertain:
    "Unklar, ob das gespeichert wurde. Bitte auf der Seite nachsehen, bevor du es noch einmal versuchst.",
  /** The same, but the list could not be read again either. */
  uncertainStale:
    "Unklar, ob das gespeichert wurde. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
  /** Above the list after the API confirmed a row, which leaves it; `{outcome}` is the button pressed. */
  saved: "Gespeichert: {lesson} – {outcome}",
  close: "Schließen",
};

/**
 * The dialog "Termin eintragen" (A4, docs/specs/admin-app.md, "A4 and B4" and L3): its fields and a message per
 * error code the create and the quote meet (Error codes).
 */
export const addLesson = {
  open: "Termin eintragen",
  title: "Termin eintragen",
  close: "Schließen",
  student: "Schüler",
  studentPlaceholder: "Schüler wählen",
  payer: "Rechnung an",
  /** `ambiguous` from the API's payer read: several parties pay for the student. */
  payerAmbiguous: "Mehrere Zahler",
  /** The payer read failed: whether several parties pay is not known. */
  payerFailed: "Nicht geprüft, ob es mehrere Zahler gibt",
  subject: "Fach",
  date: "Datum",
  time: "Beginn",
  duration: "Dauer",
  /** The chosen chip carries the unit, as in the mockup. */
  minutes: "{minutes} Min.",
  otherDuration: "Andere Dauer",
  otherDurationHint: "Min.",
  rate: "Eigener Satz",
  rateHint: "€ pro Stunde, optional",
  amount: "Betrag",
  /** While the API's quote for the current inputs is on its way. */
  amountPending: "Wird geladen …",
  amountFailed: "Betrag nicht geladen",
  amountRetry: "Erneut laden",
  note: "Notiz",
  held: "Als gehalten abhaken",
  cancel: "Abbrechen",
  submit: "Eintragen",
  /** By the API's error `code`, never its `detail`; a code without a message shows `failed`. */
  errors: {
    lesson_already_exists: "Der Schüler hat zu dieser Zeit schon einen Termin.",
    lesson_not_started: lessonNotStarted,
    rate_not_quarter_hour:
      "Diesen Satz nimmt die API nicht: in Cent muss er durch 4 teilbar sein.",
    unknown_student: "Diesen Schüler gibt es nicht.",
    validation_error: "Die API hat diese Angaben nicht angenommen.",
  } as Readonly<Record<string, string>>,
  /** The form misses a field or holds one the site cannot send; nothing was sent. */
  invalid: "Bitte Schüler, Fach, Datum, Beginn und Dauer angeben.",
  invalidRate: "Den eigenen Satz bitte in Euro angeben, etwa 40 oder 40,50.",
  failed: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  /** A timeout, a broken answer or a server error: the lesson may exist, so the page was read again. */
  uncertain:
    "Ob der Termin eingetragen wurde, ist offen. Die Seite ist neu geladen.",
  /** The same, but the page could not be read again either. */
  uncertainStale:
    "Ob der Termin eingetragen wurde, ist offen. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
};

/** "Lässt sich nicht ändern": a lesson on an invoice, shown on a refusal and on a popover that opens read-only. */
const lessonCharged =
  "Dieser Termin steht schon auf einer Rechnung und lässt sich nicht mehr ändern.";

/**
 * The popover "Termin bearbeiten" (docs/specs/admin-app.md, A2 and L2): its fields, "Neu ermitteln", and a message
 * per error code the update and the payer's resolve meet (Error codes).
 */
export const editLesson = {
  /** The trigger's name for screen readers, before the row's day, time and name; the panel's name. */
  open: "Termin bearbeiten",
  title: "Termin bearbeiten",
  close: "Schließen",
  /** The subtitle: the full name and the appointment's day and time. */
  planned: "{name} · geplant {time}",
  date: "Datum",
  time: "Beginn",
  end: "Ende",
  duration: "Dauer",
  /** The chosen chip carries the unit, as in the mockup. */
  minutes: "{minutes} Min.",
  otherDuration: "Andere Dauer",
  otherDurationHint: "Min.",
  rate: "Eigener Satz",
  rateHint: "€ pro Stunde, optional",
  amount: "Betrag",
  note: "Notiz",
  cancel: "Abbrechen",
  submit: "Speichern",
  /** A lesson charged on an invoice opens read-only and says why. */
  charged: lessonCharged,
  /** "Neu ermitteln": the payer of a lesson without a stored one, resolved afresh (`resolve-payer`). */
  resolvePayer: "Neu ermitteln",
  /** "Neu ermitteln" and "Absage eintragen" close the popover: they wait while a typed change is not stored yet. */
  unsaved: "Bitte erst die Änderungen speichern oder zurücknehmen.",
  /** The student still has several payers: the lesson keeps none, and its block stays blocked. */
  payerAmbiguous:
    "Für diesen Schüler zahlen weiterhin mehrere. Der Termin bleibt ohne Zahler.",
  /** By the API's error `code`, never its `detail`; a code without a message shows `failed`. */
  errors: {
    lesson_already_exists: "Der Schüler hat zu dieser Zeit schon einen Termin.",
    lesson_charged: lessonCharged,
    prepaid_account_closed: lessonSettled,
    lesson_not_billable: "Dieser Termin wird nicht abgerechnet.",
    lesson_not_found: "Diesen Termin gibt es nicht mehr.",
    /** A held lesson moved more than 30 minutes ahead (SF2-8): worded for the move, without the window's minutes. */
    lesson_not_started:
      "Ein gehaltener Termin kann nicht so weit in die Zukunft rücken. Bitte einen früheren Beginn wählen.",
    rate_not_quarter_hour:
      "Diesen Satz nimmt die API nicht: in Cent muss er durch 4 teilbar sein.",
    unknown_student: "Diesen Schüler gibt es nicht.",
    validation_error: "Die API hat diese Angaben nicht angenommen.",
  } as Readonly<Record<string, string>>,
  /** The form holds a field the site cannot send; nothing was sent. */
  invalid: "Bitte Datum, Beginn und Dauer angeben.",
  invalidRate: "Den eigenen Satz bitte in Euro angeben, etwa 40 oder 40,50.",
  failed: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  /** A timeout, a broken answer or a server error: the change may be stored, so the page was read again. */
  uncertain:
    "Unklar, ob das gespeichert wurde. Bitte auf der Seite nachsehen, bevor du es noch einmal versuchst.",
  /** The same, but the page could not be read again either. */
  uncertainStale:
    "Unklar, ob das gespeichert wurde. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
};

/**
 * The dialog "Absage eintragen" (B4, docs/specs/admin-app.md, "A4 and B4" and L6), opened from the popover: its
 * fields, the preview's banner, and a message per error code the cancellation meets (Error codes).
 */
export const recordCancellation = {
  /** The popover's button that opens B4. */
  open: "Absage eintragen",
  title: "Absage eintragen",
  close: "Schließen",
  /** The subtitle: full name, subject, the lesson's day and time. */
  lesson: "{name} · {subject} · {day} · {time}",
  kind: "Wer sagt ab",
  kinds: {
    family: "Familie sagt ab",
    maintainer: "Ich sage ab",
    no_show: "Nicht erschienen",
  },
  cancelledAt: "Abgesagt am",
  /** Under the time of a family's cancellation stored without one: it is saved without, unless one is known. */
  timeUnknown: "Ohne Zeitpunkt eingetragen. Nur ergänzen, wenn er bekannt ist.",
  channel: "Über",
  channels: { whatsapp: "WhatsApp", phone: "Telefon", email: "E-Mail" },
  /** The accessible name of "verspätet" and "rechtzeitig", a family's choice. */
  notice: "Frist",
  statuses: { cancelled: "verspätet", not_held: "rechtzeitig" },
  /** The banner: the preview's `minutes_before`, worded in its unit; the singular for a value of 1. */
  span: {
    minutes: { one: "Minute", many: "Minuten" },
    hours: { one: "Stunde", many: "Stunden" },
    days: { one: "Tag", many: "Tage" },
  },
  /** The preview for the current kind and time: on its way, or not read; the button asks again. */
  previewPending: "Wird geladen …",
  previewFailed: "Frist und Betrag nicht geladen",
  previewRetry: "Erneut laden",
  before: "{value} {unit} vorher",
  after: "{value} {unit} nach Beginn",
  /** The preview's `notice`, beside the time. */
  notices: { late: "unter 24 h", in_time: "kostenlos" },
  /** What is chosen does not fit the preview's `notice` of "Abgesagt am"; nothing is changed for the maintainer. */
  conflicts: {
    late: "Nach „Abgesagt am“ ist die Absage verspätet, gewählt ist „rechtzeitig“.",
    in_time:
      "Nach „Abgesagt am“ ist die Absage rechtzeitig, gewählt ist „verspätet“.",
  },
  billing: "Abrechnung",
  billings: { bill: "Berechnen", waive: "Kulanz – nicht berechnen" },
  reason: "Grund",
  reasons: { emergency: "Notfall", school: "Schule", other: "Sonstiges" },
  cancel: "Abbrechen",
  submit: "Absage speichern",
  /** The API stored it: the page is read again behind the dialog. */
  recorded: "Absage gespeichert.",
  /**
   * By the API's error `code`, never its `detail`; a code without a message shows `failed`, or `unchecked` when the
   * read before the write failed.
   */
  errors: {
    lesson_charged: lessonCharged,
    prepaid_account_closed: lessonSettled,
    lesson_not_found: "Diesen Termin gibt es nicht mehr.",
    validation_error: "Diese Angaben passen für die API nicht zusammen.",
  } as Readonly<Record<string, string>>,
  /** The form misses a choice or holds a field the site cannot send; nothing was sent. */
  missing: {
    missing_time: "Bitte angeben, wann abgesagt wurde.",
    missing_status: "Bitte „verspätet“ oder „rechtzeitig“ wählen.",
    missing_billing: "Bitte die Abrechnung wählen.",
    invalid: "Diese Angaben lassen sich nicht senden. Bitte prüfen.",
  },
  failed: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  outdated: lessonOutdated,
  changed: lessonChanged,
  minutesChanged: lessonMinutesChanged,
  unchecked: lessonUnchecked,
  /** A timeout, a broken answer or a server error: the cancellation may be stored, so the page was read again. */
  uncertain:
    "Unklar, ob die Absage gespeichert wurde. Bitte auf der Seite nachsehen, bevor du es noch einmal versuchst.",
  /** The same, but the page could not be read again either. */
  uncertainStale:
    "Unklar, ob die Absage gespeichert wurde. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
};
