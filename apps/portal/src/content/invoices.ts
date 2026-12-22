import { billing } from "./billing";

/**
 * A3 Rechnungen and A2's open-invoices box (docs/specs/admin-app.md, A3 and I1): the header, the tabs, the search,
 * the table and a label per display state and kind the API sends. The keys of `states` and `kinds` are the
 * contract's codes: a code the contract gains is a label here, which the typecheck asks for.
 */
export const invoices = {
  /** The line beside the page title, from the API's summary. */
  header: {
    /** The line's name in its error state. */
    title: "Summen",
    open: "{count} offen",
    overdue: "{count} überfällig",
    /** When the API's invoice refresh last succeeded, `{time}` in Berlin. */
    refreshed: "sevDesk · Stand {time}",
  },
  /** The tabs: one per view of the API's list (`?status=`). */
  tabs: {
    label: "Filter",
    all: "Alle",
    draft: "Entwürfe",
    open: "Offen",
    overdue: "Überfällig",
    paid: "Bezahlt",
    cancelled: "Storniert",
  },
  search: {
    label: "Rechnungen durchsuchen",
    placeholder: "Suchen",
  },
  list: {
    /** The list's name, also in its error state. */
    title: "Rechnungsliste",
    empty: "Keine Rechnungen.",
    noHits: "Keine Rechnung passt zur Suche.",
  },
  columns: {
    status: "Status",
    number: "Nummer",
    date: "Datum",
    recipient: "Empfänger",
    lessons: "Termine",
    due: "Fällig",
    amount: "Betrag",
  },
  /** A draft has no number yet: the link's name for screen readers, told apart by recipient and date. */
  noNumber: "Ohne Nummer, {payer}, {date}",
  minutes: billing.minutes,
  /** The API's `display_state` of an invoice. */
  states: {
    pending: "Wird erstellt",
    unknown: "Wird geprüft",
    failed: "Fehlgeschlagen",
    draft: "Entwurf",
    cancelled: "Storniert",
    discarded: "Verworfen",
    paid: "Bezahlt",
    overdue: "Überfällig",
    partly_paid: "Teilbezahlt",
    open: "Offen",
    needs_check: "Prüfen",
  },
  /** An invoice's mark from its `kind`; `null` marks nothing. */
  kinds: {
    lessons: null,
    topup: "Vorkasse",
  },
  /** The flags the API sets on an invoice, each a mark beside its state. */
  marks: {
    label: "Hinweise",
    drift: "Weicht ab",
    sevdeskMissing: "Fehlt in sevDesk",
    sevdeskAmountDiffers: "Betrag geändert",
  },
  /** A state, kind or history event the API sent that has no label here (Error codes). */
  unknownCode: "Unbekannt",
  /** The aside beside the list (`?rechnung=`, I2): one invoice as `GET /billing/invoices/{id}` sends it. */
  detail: {
    /** The aside's name, also in its error state. */
    label: "Rechnungsdetails",
    close: "Schließen",
    /** By the API's error `code`, never its `detail`: an invoice the API does not know. */
    missing: {
      invoice_not_found: "Diese Rechnung gibt es nicht.",
    },
    /** The amount box's label, by the API's `display_state` and due day. */
    dueOn: "Fällig am {date}",
    overdueSince: "Fällig seit {date}",
    amount: "Betrag",
    /** sevDesk's sum, shown while the API marks a difference (`drift`, `sevdesk_amount_differs`). */
    sevdeskTotal: "In sevDesk",
    paid: "Bezahlt",
    open: "Noch offen",
    /** The positions' heading, by the invoice's kind. */
    positions: {
      lessons: "Termine",
      topup: "Positionen",
    },
    /** A position whose charge stopped counting (the invoice failed, was discarded or cancelled). */
    voided: "entfällt",
    minutes: billing.minutes,
    /** The history the API stores, by its `event`; an amount paid follows the label. */
    history: "Verlauf",
    events: {
      created: "Erstellt",
      sent: "Versendet",
      partly_paid: "Teilzahlung",
      paid: "Bezahlt",
      overdue: "Fällig, nicht bezahlt",
      cancelled: "Storniert",
      discarded: "Verworfen",
    },
    /** A top-up's use from its account's statement. */
    usage: {
      title: "Vorkasse",
      hours: "{left} von {total} Stunden übrig",
      /** The credit booked for the top-up, where it is not the invoice's sum ("Betrag übernehmen"). */
      credit: "Als Guthaben gebucht",
      /** Beside a negative balance, in euros: the API sends no hours for it (A3, Detail). */
      deficit: "Guthaben im Minus",
      lessons: "Verrechnete Termine",
    },
    sevdesk: "In sevDesk öffnen",
    /** What to do while the API flags the invoice `sevdesk_missing`: nothing settles it on its own. */
    sevdeskMissing: {
      draft:
        "sevDesk kennt diesen Entwurf nicht mehr. Ist er dort gelöscht, trage ihn mit „Entwurf verworfen“ ein.",
      issued:
        "sevDesk kennt diese Rechnung nicht mehr. Bitte prüfe sie in sevDesk. Hier lässt sich das noch nicht eintragen.",
    },
  },
  /**
   * The recordings in the aside (I3): each asks once more, then sends one API operation; the answer by the API's
   * fields, a refusal by its error `code`, never its `detail`.
   */
  recordings: {
    label: "Aktionen",
    actions: {
      refresh: "Aktualisieren",
      discard: "Entwurf verworfen",
      markCancelled: "Storno eintragen",
      reconcile: "Abgleichen",
      acceptSevdeskAmount: "Betrag übernehmen",
    },
    /** The confirmation's question, before the recording is sent. */
    questions: {
      refresh: "Rechnung neu aus sevDesk lesen?",
      discard: "Entwurf in sevDesk gelöscht? Dann als verworfen eintragen.",
      markCancelled: "Storno in sevDesk angelegt? Dann hier eintragen.",
      reconcile: "Rechnung mit sevDesk abgleichen?",
      acceptSevdeskAmount: "Bruttobetrag aus sevDesk als Guthaben übernehmen?",
    },
    /** Before the question of "Betrag übernehmen": both sums as the API sent them. */
    amounts: {
      invoice: "Rechnung: {amount}.",
      sevdesk: "Zuletzt in sevDesk gelesen: {amount}.",
    },
    cancel: "Abbrechen",
    /** While a recording runs. */
    running: {
      refresh: "Wird aus sevDesk gelesen …",
      discard: "Wird als verworfen eingetragen …",
      markCancelled: "Storno wird eingetragen …",
      reconcile: "Wird mit sevDesk abgeglichen …",
      acceptSevdeskAmount: "Betrag wird übernommen …",
    },
    /** After the API took a recording; the page shows the invoice as it is now. */
    done: {
      refresh: "Aus sevDesk gelesen.",
      discard: "Als verworfen eingetragen.",
      markCancelled: "Storno eingetragen.",
      acceptSevdeskAmount: "Betrag übernommen.",
    },
    /**
     * What the end of an invoice means for what it billed, after `done` or a failed reconcile. A top-up has no lessons:
     * its Storno voids its credit, and its draft never carried any.
     */
    consequences: {
      lessonsOpen: "Die Termine sind wieder offen.",
      creditVoided: "Das Guthaben aus dieser Rechnung entfällt.",
      noCredit: "Am Guthaben ändert sich nichts.",
    },
    /** A refresh's `differences`: what sevDesk holds differently from what was sent. */
    differences: "In sevDesk anders: {list}",
    difference: {
      sum: "Summe",
      positions: "Positionen",
    },
    /** A reconcile's answer. */
    reconciled: {
      created: "Entwurf in sevDesk gefunden.",
      failed: "Kein Entwurf in sevDesk: Die Rechnung ist fehlgeschlagen.",
      undecided: "Nicht eindeutig. Diese Entwürfe in sevDesk vergleichen:",
    },
    /** A draft a reconcile lists: its number (or none), sum and creation time as sevDesk reports them. */
    candidates: "Entwürfe in sevDesk",
    candidateNoNumber: "Ohne Nummer",
    candidateOpen: "In sevDesk öffnen",
    /** By the API's error `code` (docs/specs/admin-app.md, Error codes). */
    errors: {
      invoice_state:
        "Das geht bei dieser Rechnung gerade nicht. Nichts geändert.",
      invoice_not_found: "Diese Rechnung gibt es nicht.",
      /** A reconcile while sevDesk may still be saving the draft: `pending` or `unknown`, by the API's clock. */
      invoice_reconcile_too_early:
        "Zu früh zum Abgleichen: sevDesk speichert den Entwurf vielleicht noch. Bitte in ein paar Minuten noch einmal versuchen.",
      prepaid_account_closed:
        "Das Vorkasse-Konto ist abgeschlossen. Nichts geändert.",
      sevdesk_unavailable:
        "sevDesk ist gerade nicht erreichbar. Nichts geändert.",
      sevdesk_refused:
        "Die knotum API nutzt sevDesk gerade nicht. Nichts geändert.",
    },
    /** Added to `invoice_state`: what was on screen may have been out of date. */
    reread: "Die Rechnung ist neu geladen.",
    /** Any code without a message of its own. */
    failed: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
    /** After a timeout, a server error or an answer off the contract: it may have happened. */
    uncertain:
      "Ob das geklappt hat, ist offen. Bitte die Rechnung prüfen, bevor du es noch einmal versuchst.",
    /** The answer was lost, and the page could not be read again either. */
    uncertainStale: billing.unclearStale,
    /** A refresh whose answer says that sevDesk does not know the invoice. */
    missing: "sevDesk kennt diese Rechnung nicht.",
    /** Takes an answer away that stands above the list. */
    close: "Schließen",
  },
  pager: { ...billing.pager, navigation: "Seiten der Rechnungen" },
  /** A2's box of open invoices (A2, Aside). */
  aside: {
    /** The box's name, also in its error state. */
    title: "Offene Rechnungen",
    overdue: "Überfällige Rechnungen",
    due: "fällig {date}",
    all: "Alle Rechnungen",
  },
} as const;
