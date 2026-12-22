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
  /**
   * The check before a draft (docs/specs/admin-app.md, AD-14, A2 "The check" and L5): the API's preview, the create
   * and each of its outcomes in its own words; a message per error code they meet (Error codes).
   */
  check: {
    /** A ready block's button; the sum is the block's `total_cents`. */
    button: "Rechnung erstellen · {sum}",
    title: "Rechnung prüfen",
    close: "Schließen",
    cancel: "Abbrechen",
    loading: "Die Vorschau wird geladen …",
    payer: "Rechnung an {payer}",
    invoiceDate: "Rechnungsdatum",
    delivery: "Leistungszeitraum",
    timeToPay: "Zahlungsziel",
    days: (days: number) => (days === 1 ? "1 Tag" : `${days} Tage`),
    positions: "Positionen",
    columns: {
      part: "Leistung",
      description: "Termin",
      minutes: "Dauer",
      rate: "Satz",
      amount: "Betrag",
    },
    rate: "{rate}/h",
    total: "Summe",
    /**
     * What stands in the planned invoice's texts where sevDesk fills in a value when it renders, by its placeholder's
     * name (`[%ZAHLUNGSZIEL%]`); any other one shows `placeholder`.
     */
    placeholders: {
      DOKUMENTENNUMMER: "[Rechnungsnummer]",
      RECHNUNGSNUMMER: "[Rechnungsnummer]",
      ZAHLUNGSZIEL: "[Fälligkeitsdatum]",
      VOLLEANREDE: "[Anrede]",
      KONTAKTPERSON: "[Kontaktperson]",
      BETRAG: "[Rechnungsbetrag]",
    } as Readonly<Record<string, string>>,
    placeholder: "[wird von sevDesk ergänzt]",
    blockers: "Das hält die Rechnung auf",
    warnings: "Hinweise",
    /** `payer_changed`: confirming keeps the stored payer; this asks the CRM anew and reloads the check. */
    resolvePayer: "Neu ermitteln",
    /** Confirming sends the previewed lessons with the preview's fingerprint (AD-14, AD-15). */
    create: "Entwurf erstellen · {sum}",
    creating: "Entwurf wird erstellt …",
    retry: "Erneut laden",
    /** The preview changed since it was shown: the check reloads and nothing was created. */
    outdated:
      "Seit der Vorschau hat sich etwas geändert. Die Prüfung ist neu geladen; erstellt wurde nichts.",
    created: "Der Entwurf liegt in sevDesk.",
    /** A created draft whose sum or positions differ in sevDesk, or that could not be read back (`drift`). */
    drift:
      "Der Entwurf in sevDesk weicht ab (Summe oder Positionen) oder ließ sich nicht lesen: bitte dort prüfen.",
    /** The mark of an outcome that is no failure either: a draft may exist (`unknown` and `open`). */
    openMark: "Ungeklärt",
    /** `unknown`: it is not known whether sevDesk got the draft; reconcile in A3 settles it, never a retry here. */
    unknown:
      "Ob sevDesk den Entwurf angelegt hat, ist offen. Bitte zuerst unter „Rechnungen“ abgleichen. Bis dahin bleiben die Termine auf dieser Rechnung.",
    /** `failed`: sevDesk refused the draft; its lessons are open again. */
    failed:
      "sevDesk hat den Entwurf nicht angelegt. Die Termine sind wieder offen.",
    /** The API's dry run: the planned draft, nothing stored or sent; never shown as created. */
    dryRun: "Probemodus: nichts angelegt und nichts an sevDesk gesendet.",
    dryRunMark: "Probemodus",
    /** A timeout, a server error or an answer off the contract: a draft may exist, so nothing is retried; the page's own regions say whether they could be read again. */
    open: "Ob der Entwurf angelegt wurde, ist offen. Bitte unter „Rechnungen“ nachsehen, bevor du es noch einmal versuchst.",
    /** The same, but the page could not be read again either. */
    openStale:
      "Ob der Entwurf angelegt wurde, ist offen. Bitte lade die Seite neu und sieh unter „Rechnungen“ nach, bevor du es noch einmal versuchst.",
    toInvoices: "Unter „Rechnungen“ ansehen",
    /** "Neu ermitteln" without a sure answer: the check reloads. */
    resolveOpen:
      "Ob der Zahler neu ermittelt wurde, ist offen. Die Prüfung ist neu geladen.",
    /** "Neu ermitteln" on a check the server no longer holds: nothing was sent, the check reloads. */
    resolveStale:
      "Die Prüfung war nicht mehr aktuell und ist neu geladen. Der Zahler wurde nicht neu ermittelt.",
    previewFailed: "Die Vorschau ließ sich nicht laden.",
    /** By the API's error `code`, never its `detail`; a code without a message shows `failed` (Error codes). */
    errors: {
      lesson_not_found: "Einen dieser Termine gibt es nicht mehr.",
      lesson_charged: "Ein Termin steht inzwischen auf einer anderen Rechnung.",
      /** "Neu ermitteln" on a lesson charged to a closed credit account meanwhile. */
      prepaid_account_closed:
        "Ein Termin ist inzwischen mit einem abgeschlossenen Vorkasse-Konto verrechnet.",
      invoice_blocked: "Inzwischen hält etwas die Rechnung auf.",
      mixed_payers: "Diese Termine gehören inzwischen zu mehreren Zahlern.",
      validation_error: "Die API hat diese Angaben nicht angenommen.",
      sevdesk_unavailable:
        "sevDesk ist gerade nicht erreichbar. Angelegt wurde nichts.",
      sevdesk_refused:
        "Die API darf sevDesk gerade nicht nutzen. Angelegt wurde nichts.",
    } as Readonly<Record<string, string>>,
    generic: "Das hat nicht geklappt. Angelegt wurde nichts.",
  },
  /**
   * "Alle erstellen" in the aside (docs/specs/admin-app.md, L8): one check of every ready block, each with its own
   * preview, then one create per block in order, each block's outcome in the check's words (`check`). It creates
   * drafts only; labels after the API's `sending_enabled` (AD-04) come with the send (I4).
   */
  createAll: {
    button: "Alle erstellen",
    /** The dialog's title and name: before the run, while it creates, and how it ended. */
    titles: {
      check: "Alle Rechnungen prüfen",
      running: "Entwürfe werden erstellt",
      created: "Entwürfe erstellt",
      /** The run went through, yet no block got a draft. */
      none: "Kein Entwurf erstellt",
      /** The run left no block out, yet whether sevDesk holds the last draft is open. */
      open: "Ein Entwurf ist offen",
      stopped: "Erstellen angehalten",
    },
    /** The run's blocks, as a list. */
    blocks: "Bereite Blöcke",
    listing: "Die bereiten Blöcke werden geladen …",
    listFailed: "Die bereiten Blöcke ließen sich nicht laden.",
    empty: "Gerade ist nichts bereit.",
    previewing: (count: number, total: number) =>
      `Vorschau ${count} von ${total} wird geladen …`,
    waiting: "Wartet auf die Vorschau",
    confirm: "Entwürfe erstellen",
    creating: (count: number, total: number) =>
      `Entwurf ${count} von ${total} wird erstellt …`,
    /** A block whose preview shows a blocker or failed: it is named and left out of the run. */
    skipped: "Übersprungen",
    /** The create answered `preview_outdated`: the block's check is reloaded, and this run creates nothing for it. */
    outdated:
      "Seit der Vorschau hat sich etwas geändert. Die Prüfung ist neu geladen; erstellt wurde nichts.",
    /** Another tab deferred the block, say, after its preview: it left the ready blocks, so nothing was sent. */
    notReady:
      "Übersprungen: Der Block ist nicht mehr bereit, zum Beispiel weil er zurückgestellt wurde. Erstellt wurde nichts.",
    /** The ready blocks could not be read again right before the create, so nothing was sent. */
    notChecked:
      "Nicht erstellt: Ob der Block noch bereit ist, ließ sich nicht prüfen.",
    /** Not created: the run stopped at an open outcome before this block. */
    notRun: "Nicht erstellt: Der Lauf wurde vorher angehalten.",
    /**
     * How the run ended: every outcome settled; an `unknown` or open outcome on its last block; or one before others,
     * which stops the run, as sevDesk may be slow or down.
     */
    ended: {
      settled: "Fertig.",
      open: "Bei einem Entwurf ist offen, ob sevDesk ihn angelegt hat.",
      stopped:
        "Angehalten: Bei einem Entwurf ist offen, ob sevDesk ihn angelegt hat. Die übrigen wurden nicht erstellt.",
      /** The ready blocks could not be read again: nothing is open, but no further block may be created unchecked. */
      notChecked:
        "Angehalten: Die bereiten Blöcke ließen sich nicht noch einmal laden. Weitere Entwürfe wurden nicht erstellt.",
    },
  },
  /**
   * "Zurückstellen" on a block with a payer and "Jetzt abrechnen" on a deferred one (docs/specs/admin-app.md, A2
   * and L7); a message per error code they meet (Error codes).
   */
  /** A write whose answer was lost, and the page could not be read again either. */
  unclearStale:
    "Ob das geklappt hat, ist offen. Bitte lade die Seite neu, bevor du es noch einmal versuchst.",
  deferral: {
    button: "Zurückstellen",
    /** The popover's name. */
    label: "Zurückstellen bis",
    choices: {
      nextLesson: "Bis zum nächsten Termin",
      endOfWeek: "Bis Ende der Woche",
      endOfMonth: "Bis Monatsende",
    },
    date: "Datum wählen",
    dateSubmit: "Bis zu diesem Tag",
    deferring: "Wird zurückgestellt …",
    release: "Jetzt abrechnen",
    releasing: "Wird freigegeben …",
    /** A timeout, a server error or an answer off the contract: nothing is retried, and the page may not have loaded. */
    open: "Ob der Block zurückgestellt ist, ist offen. Bitte auf der Seite nachsehen, bevor du es noch einmal versuchst.",
    releaseOpen:
      "Ob der Block freigegeben ist, ist offen. Bitte auf der Seite nachsehen, bevor du es noch einmal versuchst.",
    /** By the API's error `code`, never its `detail`; a code without a message shows `failed` (Error codes). */
    errors: {
      deferral_not_after_today:
        "Dieser Tag ist schon erreicht. Bitte einen späteren wählen.",
      party_not_found: "Diesen Zahler gibt es nicht mehr.",
      validation_error: "Die API hat dieses Datum nicht angenommen.",
    } as Readonly<Record<string, string>>,
    failed: "Das hat nicht geklappt. Zurückgestellt wurde nichts.",
    releaseFailed: "Das hat nicht geklappt. Der Block bleibt zurückgestellt.",
  },
  /**
   * "Mit Vorkasse verrechnen" on a prepaid block (docs/specs/admin-app.md, Q12 and L11): a confirmation naming the
   * payer and what the API does, then one settle of the block's credit account; a message per error code it meets
   * (Error codes).
   */
  settle: {
    button: "Mit Vorkasse verrechnen",
    title: "Mit Vorkasse verrechnen",
    /** What the API's settle does: every open lesson in the account's window. */
    confirm: (payer: string) =>
      `Alle offenen Termine im Zeitraum des Vorkasse-Kontos von ${payer} werden mit dem Guthaben verrechnet.`,
    /** The API settles beyond the credit too, and offers no preview of the balance: so this shows before each one. */
    warning:
      "Achtung: Reicht das Guthaben nicht, wird trotzdem verrechnet und das Guthaben geht ins Minus.",
    submit: "Verrechnen",
    cancel: "Abbrechen",
    settling: "Wird verrechnet …",
    /** The API confirmed the settle and charged the block's lessons: the page is read again. */
    done: "Mit Vorkasse verrechnet.",
    close: "Schließen",
    /** The API confirmed the settle but charged no lesson. */
    nothing: "Verrechnet wurde kein Termin.",
    /** A timeout, a server error or an answer off the contract: nothing is retried, and the page may not have loaded. */
    open: "Ob verrechnet wurde, ist offen. Bitte auf der Seite nachsehen, bevor du es noch einmal versuchst.",
    /** By the API's error `code`, never its `detail`; a code without a message shows `failed` (Error codes). */
    errors: {
      prepaid_account_not_found: "Dieses Vorkasse-Konto gibt es nicht mehr.",
      validation_error: "Die API hat dieses Vorkasse-Konto nicht angenommen.",
    } as Readonly<Record<string, string>>,
    failed: "Das hat nicht geklappt. Verrechnet wurde nichts.",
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
