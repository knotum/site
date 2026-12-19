/**
 * A2's payer blocks (docs/specs/admin-app.md, A2 and L4): the header's and the aside's numbers, the regions
 * "Bereit" and "Zurückgestellt", and a label per route, blocker and warning the API sends on a block. The keys of
 * `routes`, `blockers` and `warnings` are the contract's codes: a code the contract gains is a label here, which
 * the typecheck asks for.
 */
export const billing = {
  /** The line under the page title, from the API's summary. */
  header: {
    /** The line's name in its error state. */
    title: "Summen",
    ready: "{count} bereit",
    deferred: "{count} zurückgestellt",
  },
  ready: {
    title: "Bereit",
    empty: "Gerade ist nichts bereit.",
    /** The block list's pager: one for the ready blocks, one for the blocked ones. */
    readyPager: "Seiten der bereiten Blöcke",
    blockedPager: "Seiten der gesperrten Blöcke",
  },
  deferred: {
    title: "Zurückgestellt",
    pager: "Seiten der zurückgestellten Blöcke",
  },
  aside: {
    /** The aside's name, also in its error state. */
    label: "Bereit zum Abrechnen",
    title: "Bereit",
    invoices: (count: number) =>
      count === 1 ? "1 Rechnung" : `${count} Rechnungen`,
  },
  block: {
    lessons: (count: number) => (count === 1 ? "1 Termin" : `${count} Termine`),
    deferredUntil: "bis {date}",
    /** A blocked block whose payer deferred it still says until when (a `manual` block, A-B20). */
    deferredMark: "Zurückgestellt bis {date}",
    sum: "Summe",
    marks: "Hinweise",
  },
  /** The columns of a block's rows. */
  columns: {
    day: "Tag",
    time: "Zeit",
    student: "Schüler",
    subject: "Fach",
    minutes: "Dauer",
    cancellation: "Absage",
    amount: "Betrag",
  },
  minutes: "{minutes} Min.",
  planned: "geplant {minutes} Min.",
  /** The cancellation chip, from the lesson's `cancellation.kind` and `status` (A2), never from times. */
  cancellation: {
    late: "Absage < 24 h",
    noShow: "Nicht erschienen",
  },
  /** A block's mark from its route; `null` marks nothing. */
  routes: {
    invoice: null,
    manual: "BuT",
    prepaid: "Vorkasse",
  },
  /** The preview's blockers a block carries (Error codes). */
  blockers: {
    lesson_not_open: "Termin nicht mehr offen",
    lesson_not_ended: "Termin noch nicht vorbei",
    payer_ambiguous: "Mehrere Zahler",
    payer_missing: "Kein Zahler hinterlegt",
    no_sevdesk_contact: "Kein sevDesk-Kontakt",
    manual_payer: "Wird von Hand abgerechnet",
    prepaid_payer: "Wird mit Vorkasse verrechnet",
    subject_without_part: "Fach ohne sevDesk-Artikel",
  },
  /** A code the API sent on a block that has no label here (Error codes). */
  unknownCode: "Unbekannter Hinweis",
  /** The preview's warnings a block carries; they block nothing. */
  warnings: {
    payer_changed: "Zahler geändert",
  },
  /** The pagers' words. */
  pager: {
    previous: "Vorherige Seite",
    next: "Nächste Seite",
    page: (page: number) => `Seite ${page}`,
    range: ({ from, to, total }: { from: number; to: number; total: number }) =>
      `${from}–${to} von ${total}`,
  },
} as const;
