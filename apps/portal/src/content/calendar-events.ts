/**
 * A2's region of calendar occurrences without a lesson, or whose lesson's appointment changed
 * (docs/specs/admin-app.md, L10).
 */
export const calendarEvents = {
  title: "Aus dem Kalender",
  /** The count's name for screen readers; the count itself is the API's `total`. */
  count: "{count} Kalendertermine",
  /** Why the import made no lesson of an occurrence, one label per `NoLessonReason` of the API. */
  reasons: {
    all_day: "Ganztägig",
    tentative: "Mit Vorbehalt",
    phone: "Telefonat",
    first_meeting: "Erstgespräch",
    no_title_pattern: "Titel nicht erkannt",
    duration: "Dauer passt nicht",
    unmatched: "Name unbekannt",
    ambiguous: "Name mehrdeutig",
  },
  marks: {
    cancelled: "Abgesagt",
    changed: "Geändert",
    vanished: "Verschwunden",
  },
  actions: {
    assign: "Zuordnen",
    dismiss: "Ausblenden",
    confirmDismiss: "Wirklich ausblenden",
    acknowledge: "Gesehen",
    cancel: "Abbrechen",
  },
  assign: {
    student: "Schüler",
    studentPlaceholder: "Schüler wählen",
    subject: "Fach",
    minutes: "Minuten",
    /** `{name}`: the name as the calendar writes it. */
    alias: "„{name}“ künftig zuordnen",
    submit: "Termin anlegen",
  },
  errors: {
    /** A message per error code the region meets (docs/specs/admin-app.md, Error codes). */
    byCode: {
      calendar_event_not_assignable:
        "Dieser Termin beginnt nicht zur vollen Minute und lässt sich nicht zuordnen.",
      calendar_event_already_assigned: "Dieser Termin ist schon zugeordnet.",
      calendar_alias_already_exists:
        "Dieser Name ist schon einem Schüler zugeordnet.",
      lesson_already_exists:
        "Der Schüler hat zu dieser Zeit schon einen Termin.",
      unknown_student: "Diesen Schüler gibt es nicht.",
      calendar_event_not_found: "Diesen Kalendertermin gibt es nicht mehr.",
      validation_error: "Bitte Schüler, Fach und Minuten prüfen.",
    },
    /** After a timeout or a server error: the write may have happened, the list is read again. */
    unknown: "Ob das geklappt hat, ist offen. Die Liste ist neu geladen.",
    /** The same, but the list could not be read again either. */
    unknownStale:
      "Ob das geklappt hat, ist offen. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
    /** Any code without a message of its own. */
    generic: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  },
  failed: "Die Kalendertermine konnten nicht geladen werden.",
  retry: "Erneut laden",
} as const;
