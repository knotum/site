/** The subject screen (docs/specs/admin-app.md, L12). */
export const subjects = {
  title: "Fächer",
  empty: "Noch keine Fächer.",
  /** The accessible name of a subject's part. */
  part: "sevDesk-Artikel",
  marks: {
    unlinked: "Ohne sevDesk-Artikel",
    /** The linked part is not in sevDesk's list any more. `{id}`: its number. */
    gone: "Artikel {id} fehlt in sevDesk",
  },
  /** A linked part whose name could not be read. `{id}`: its number. */
  unnamed: "Artikel {id}",
  /** sevDesk's parts could not be read: the subjects still show, a link cannot be chosen. */
  partsFailed:
    "Die Artikel aus sevDesk konnten nicht geladen werden. Verknüpfen geht erst wieder, wenn sie geladen sind.",
  actions: {
    link: "Verknüpfen",
    change: "Ändern",
    unlink: "Trennen",
    confirmUnlink: "Wirklich trennen",
    save: "Speichern",
    cancel: "Abbrechen",
  },
  link: { placeholder: "Artikel wählen" },
  errors: {
    /** A message per error code the screen meets (docs/specs/admin-app.md, Error codes). */
    byCode: {
      subject_part_changed:
        "Die Verknüpfung wurde inzwischen geändert. Die Liste ist neu geladen.",
      sevdesk_part_unknown:
        "Diesen Artikel gibt es in sevDesk nicht mehr. Die Liste ist neu geladen.",
      subject_not_found:
        "Dieses Fach gibt es nicht mehr. Die Liste ist neu geladen.",
      sevdesk_unavailable:
        "sevDesk antwortet gerade nicht. Es wurde nichts geändert.",
      sevdesk_refused:
        "Der sevDesk-Zugang ist nicht richtig eingerichtet. Es wurde nichts geändert.",
      validation_error: "Bitte die Eingabe prüfen.",
    },
    /** After a timeout or a server error: the write may have happened, the list is read again. */
    unknown: "Ob das geklappt hat, ist offen. Die Liste ist neu geladen.",
    /** The same, but the list could not be read again either. */
    unknownStale:
      "Ob das geklappt hat, ist offen. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
    /** Any code without a message of its own. */
    generic: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  },
} as const;
