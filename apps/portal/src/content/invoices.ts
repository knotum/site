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
    /** Beside a negative rest: sevDesk reports more paid than the invoice asks for. */
    overpaid: "Noch offen (überzahlt)",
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
      /** Beside a negative balance, in euros: hours would be rounded (A3, Detail). */
      deficit: "Guthaben im Minus",
      lessons: "Verrechnete Termine",
    },
    sevdesk: "In sevDesk öffnen",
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
