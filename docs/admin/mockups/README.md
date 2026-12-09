# Admin mockups

The screens of the knotum admin, as of 2026-12-09. The ids match [`../roadmap.md`](../roadmap.md).

| Id  | Screen                        | File                            | Goal |
| --- | ----------------------------- | ------------------------------- | ---- |
| A1  | Today                         | `Gesamt-Heute.dc.html`          | 6    |
| A2  | Billing                       | `Gesamt-Abrechnen.dc.html`      | 1    |
| A3  | Invoices                      | `Gesamt-Rechnungen.dc.html`     | 1    |
| A4  | Dialog: add a lesson          | `Termin-Eintragen.dc.html`      | 1    |
| B1  | Calendar: week                | `F-Kalender-Woche.dc.html`      | 2    |
| B2  | Calendar: series              | `F-Serien.dc.html`              | 3    |
| B3  | Calendar: events              | `F-Kalender-Ereignisse.dc.html` | 3    |
| B4  | Dialog: record a cancellation | `F-Absage.dc.html`              | 1    |
| C1  | Student: overview             | `F-Schueler.dc.html`            | 5    |
| C2  | Student: lessons              | `F-Schueler-Termine.dc.html`    | 5    |
| C3  | Student: notes                | `F-Schueler-Notizen.dc.html`    | 5    |
| C4  | Student: material             | `F-Schueler-Material.dc.html`   | 5    |
| C5  | Student: invoices             | `F-Schueler-Rechnungen.dc.html` | 5    |
| C6  | Lesson window                 | `F-Unterricht.dc.html`          | 5    |
| D1  | Registrations                 | `F-Anmeldungen.dc.html`         | 4    |
| D2  | Overview (key figures)        | `F-Uebersicht.dc.html`          | 4    |

## What is binding

Data, flows, columns, states and dialogs are binding. Wording, rounding and pixel values are not: the visual
polish happens in code, on `@knotum/ui`.

## How to read the files

- Each file is one screen at 1440 px width, light theme only; A4 and B4 show dialogs on a narrower board.
- The markup is in the `<x-dc>` block: `{{…}}` is a placeholder, `<sc-for>` a loop, `<sc-if>` a condition.
- Sample data and states are in the `class Component` script at the end of each file.
- The files do not run on their own: the canvas runtime (`support.js`) is not part of the repository. They are the
  reference for layout, texts, states and sample data, not code to copy.
- The navigation links the files by their file names.
- Colours, type, spacing and radii come from `ds/tokens.json`; the same values live in `packages/ui`.
- All sample data is synthetic and consistent across the screens; "today" is Tuesday, 2026-12-08, about 15:05.

## Fixed rules from the mockups

- Always the full name of a student: several students share a first name.
- No explanatory help text in the interface.
- Tables have fixed column widths and truncate with an ellipsis. Invoices: 50 per page, pager at the bottom.
- Status colours (background / text):
  - green `#e5f3ea` / `#2e7350`: held, paid
  - amber `#fff0e6` / `#8a4210`: cancelled late, to bill
  - red `#fdebe5` / `#a3361a`: overdue
  - blue `#e3ebf7` / `#24467a`
  - grey `#eef0f2`
- Calendar:
  - offered: dashed `#4f7cc4`
  - waiting for an answer: dashed `#ff9248`
  - busy: grey hatching, no title
  - the all-day row shows one event per day plus "+n"
