# Roadmap: knotum admin

> Baseline 2026-12-09, inbox amendment 2026-12-26. The maintainer's brief for the admin across knotum API
> and knotum Site covers what exists, what is missing, the order of work and the decisions taken.
> Specs derive from it. Screen IDs refer to the [mockups](mockups/README.md).

## Summary

The knotum API is far enough along to build on: its foundation stands. What is missing is the last stretch of
billing, and a few places must move to the new direction. No rebuild is needed there. In knotum Site the website
stays as it is; the earlier portal branches are discarded and the admin is built anew from the mockups.

- **knotum API:** parties and relations, login and scopes, lessons with status, rates, payers, the calendar import
  from Outlook and the sevDesk integration are built or proven. Missing: collecting open lessons, the preview,
  creating the invoice in sevDesk and reading its state back.
- **knotum Site:** the website, booking through Cal.com, the payment page and the legal texts on the web and as PDF
  stay. The portal stack is discarded. Two of its ideas come back, built anew: an API client generated from the
  knotum API's contract, and the login through the site's server.
- **Designed from scratch:** series (the knotum API then writes to the calendar), availability through Cal.com in
  the knotum API, and the registration as a process of its own. No spec covers them yet.
- **Order:**
  1. Billing, invoices and the dialogs, including cancellations
  2. Calendar week and [WhatsApp inbox](../specs/whatsapp-inbox.md) in parallel
  3. Series and events
  4. Registrations with the form, and the overview
  5. Students
  6. Today

## What the knotum API has

Based on `main` and the specs in `docs/specs/` as of 2026-12-09.

| Area                | What it does                                                                                                                                                                                                                             | Verdict                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Parties             | Students, parents and companies; who pays for whom; subjects; contact data                                                                                                                                                               | Reuse                                                            |
| Login and scopes    | Admin accounts, password login, scopes per client and person                                                                                                                                                                             | Reuse; the site needs only its counterpart                       |
| Lessons             | Imported from the calendar or added by hand. Status planned, held, cancelled or not held; `billable` on and off; minutes correctable in 15-minute steps; start and note editable                                                         | Reuse; extend with cancellation details                          |
| Rates               | Default 30 € per hour, an own rate per student from a date, a special rate per lesson                                                                                                                                                    | Reuse                                                            |
| Payers              | Resolved from "pays for" and frozen at the tick; link to the sevDesk contact; "billed by hand" (BuT)                                                                                                                                     | Reuse                                                            |
| Calendar import     | Reads the Outlook calendar; recognises "subject with name", skips first meetings and phone calls; takes the "Abgesagt" category; matches differing names through aliases. Vanished appointments are removed, changed ticked ones flagged | Reuse; so far it runs only on request over a range of days       |
| Calendar categories | New appointments get Discord, Teams or phone as category; Outlook reports changes, a worker processes them                                                                                                                               | Built, still in its trial mode; the base for an automatic import |
| sevDesk integration | Access and identity check; invoice draft proven on the trial; texts fixed as on today's invoices; a command to link contacts                                                                                                             | Reuse                                                            |
| Billing itself      | Specified, not built: open lessons, preview, creating the invoice, reconciling, cancellation                                                                                                                                             | Build: goal 1                                                    |
| Credit accounts     | Specified, not built                                                                                                                                                                                                                     | Goal 1, built in parallel                                        |
| Open branches       | One invoice layout (no separate texts for PayPal and transfer) and an invoice lookup for the payment page                                                                                                                                | Fit the direction: review, then merge or take into goal 1        |

The knotum API does not write to the calendar except categories, sends no invoices and no e-mail, and does not know
Cal.com. These are the places where the mockups ask for more (see the deviations).

## What knotum Site has

`main` holds only the website. The portal existed only in a stack of branches, which is discarded.

| Area                       | What it does                                                                                                                              | Verdict                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Website                    | All public pages, prices, subjects, FAQ                                                                                                   | Stays                                                    |
| Booking                    | Booking and first meeting through Cal.com; the form comes from one field definition read by rendering, validation and the Cal.com mapping | Stays; the pattern for the modular registration form     |
| Payment page `/zahlung`    | Payment details from invoice number and amount                                                                                            | Stays                                                    |
| Legal texts                | AGB, privacy policy, Impressum and withdrawal notice from Markdown; web and PDF in the brand's design                                     | Stays; the consent in the registration form builds on it |
| `@knotum/ui`               | Shared components, fonts, colours                                                                                                         | Stays; admin components are added                        |
| Portal stack               | `docs/admin-helper-spec` → `build/portal-app` → `build/api-client` → `feat/portal-login` → `feat/payment-lookup` → `feat/payment-page`    | Discard and start anew                                   |
| `feat/withdrawal-function` | The electronic withdrawal function on the website                                                                                         | Not part of the portal: decided separately               |

What comes back from the portal stack, built anew:

- An API client generated from the knotum API's `openapi.json`: contract drift fails a check, not a click.
- The login runs through the site's server: tokens stay on the server, the browser holds a session cookie only.
- The site computes nothing: amounts, sums and balances always come from the knotum API.

The old admin spec ran the admin only locally and without its own design. Neither fits the mockups or push to the
iPad.

## Where the mockups deviate from the current plan

Nine points deviate. Most change existing logic; only series (6) change a principle of the knotum API and get a
spec of their own. A reviewer checks this list during the spec work.

| #   | Topic                | Planned so far                                          | Per the mockups                                                            | Consequence                                                                                                          |
| --- | -------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Combining            | One invoice per lesson by default, several by selection | One block per payer                                                        | Fits the spec: the selection in the block makes the invoice; deferring keeps lessons for later                       |
| 2   | Sending              | Drafts only; the maintainer sends in sevDesk            | "Create invoice", then a check                                             | Decided: drafts during the trial phase, then sent directly from the knotum API. Supersedes a frozen billing decision |
| 3   | Invoice state        | State, number and sums on request                       | Overdue, dunning level, part payment, due date; always current             | Read more from sevDesk and reconcile on a schedule                                                                   |
| 4   | Cancellations        | "Cancelled", billable by one click                      | Who cancelled and when, a 24-hour suggestion, "no-show", replacement slots | A lesson needs the time and kind of its cancellation; replacement slots come with goal 2                             |
| 5   | Calendar sync        | Import on request                                       | Runs by itself; deletions show                                             | Move to the existing worker                                                                                          |
| 6   | Writing the calendar | Never, except categories                                | Mark cancellations, offer slots, keep series                               | Marking works (category). Series: classic Outlook series, single occurrences removed. New, so a spec of its own      |
| 7   | Cal.com              | Only the website books through it                       | Availability, "busy" and free slots in the admin                           | New integration in the knotum API                                                                                    |
| 8   | Where the admin runs | Locally on the maintainer's Mac                         | Also on the iPad, with push                                                | Decided: hosted, public, behind the maintainer's login                                                               |
| 9   | Credit accounts      | A credit account per family                             | Not a priority                                                             | Decided: comes with goal 1, built in parallel                                                                        |

## Goals

Seven goals, each usable on its own. Goal 1 replaces the time tracker. Goals 2 and 7 follow billing in parallel.
Numbers are stable navigation IDs. Adding goal 7 leaves the IDs and order of goals 3 to 6 intact.
In the mockups, data, flows and states are binding. Wording and visual details are refined in code.

### Goal 1 - Billing and invoices

**Screens:** A2 billing, A3 invoices, A4 add a lesson, B4 record a cancellation, plus the "edit lesson" popover.

**knotum API has:** lessons with status and minutes, rates, payers, the calendar import, sevDesk access.

**knotum API needs:**

- Open lessons per payer, as one block per payer.
- "Not confirmed yet": past lessons nobody ticked.
- The invoice preview; the invoice is created only while it still matches the preview.
- Creating the invoice in sevDesk and locking its lessons, so nothing is billed twice. During the trial phase as a
  draft, afterwards finalised and sent directly.
- The invoice list with its state from sevDesk: draft, open, overdue, dunning level, part payment, paid,
  cancelled; reconciled on a schedule.
- Recording a cancellation invoice or a discarded draft; its lessons become open again.
- Credit accounts: balance per family, top-up invoice, a hint at low balance. Specified; built in parallel.
- A cancellation with its kind (family, maintainer, no-show) and time; a "bill" suggestion under 24 hours, the
  maintainer decides.
- Setting the "Abgesagt" category in Outlook.
- The calendar import running by itself instead of on request.

**knotum Site:**

- A new admin app with login and the navigation of the mockups; areas not built yet are hidden.
- Billing with ticking, minutes and "create invoice".
- Invoices with filters, 50 per page and a detail view.
- The three dialogs: add a lesson, edit a lesson, record a cancellation.

**The maintainer:** links the sevDesk contacts to the payers with the existing command, checks the rates, runs the
calendar probes, accepts the trial phase with drafts and then enables sending.

**Done when:** a month runs in parallel to the time tracker without a difference, and the invoices in sevDesk look
like today's. Then the time tracker is switched off.

### Goal 2 - Calendar week

**Screen:** B1 week. Replacement slots in the cancellation dialog become active.

**knotum API needs:**

- A week view from Outlook with all appointments, not only lessons.
- A Cal.com integration: busy times from every connected calendar, private ones as an anonymous "busy", and free
  slots for a chosen duration.
- Offering a slot (dashed), its state "waiting for an answer", accepting or withdrawing it.

**knotum Site:** the week view as in the mockup: legend, an all-day row with "+n", free slots.

**Offered slots** are Outlook appointments shown as "tentative". The import creates no lesson for them. "Accepted"
turns the appointment into "busy" and so into a normal lesson; "withdrawn" deletes it. Cal.com counts tentative
appointments as busy (tested by the maintainer). The knotum API only automates what the maintainer does by hand
today.

**Done when:** a week is planned from the admin alone, with every busy time shown correctly.

### Goal 7 - WhatsApp inbox

**Screen.** [Nachrichten](../specs/whatsapp-inbox.md) at `/admin/nachrichten` for desktop and landscape iPad.
The inbox and calendar can ship independently. Coordinate shared client, session and navigation changes.
Keep each entry hidden until its own route ships and the administrator has access.

**knotum API** groups messages by person across their numbers, computes waiting time and status, and reports
known gaps. **knotum Site** shows open requests and uncertain chats separately in the default view.
Replies stay in WhatsApp Business. Viewing a chat sends no receipt.

**Offline acceptance.** With synthetic data an administrator can assign a sender, close a request locally,
undo it from **Alle** and see a new question reopen the chat. Each gap warning stays until explicitly reviewed.
Keep reviewed gaps in sync history. A sync failure cannot look like an empty inbox.

**Integration.** Finish Q00 without a provider or test number. Then approve a provider and test with a
separate number and synthetic contacts before building the integration. Complete the end-to-end pilot in
[API feature #501](https://github.com/knotum/api/issues/501), populate the billing CRM and obtain separate
approval before connecting the business number. Portal messaging from **Alle** or a new conversation is
future work.

### Goal 3 - Series and events

**Screens:** B2 series, B3 events.

**knotum API needs (all new):**

- Series with several times per week and fortnightly rhythms (week A/B).
- Skipping one occurrence; a pause over a range for all series or for some.
- Detecting occurrences deleted in the calendar and "taking them up again".
- Events: tests, hand-ins, school holidays, public holidays, exam periods.

**How:** the knotum API creates a classic Outlook series; a pause removes single occurrences from it. Fortnightly
with two times is two series every two weeks, one week apart. A new time from a date ends the series and starts a
new one. Outlook cannot restore a removed occurrence: "take up again" creates a single appointment at the same time.
The knotum API writes appointments for the first time here, hence a spec of its own.

**Done when:** the Christmas holidays pause every series with one click, and Outlook shows the result.

### Goal 4 - Registrations, form and overview

**Screens:** D1 registrations, D2 overview, plus public forms on the website.

**knotum Site - forms:**

- First-meeting request: the existing first-meeting form stays as it is; the school year ("Klasse") comes from the
  registration ([`registration-form.md`](../specs/registration-form.md) Q10, 2026-12-12).
- The registration form behind a personal link: student, billing address, Discord or Teams, and the consent to the
  AGB, the privacy policy and the withdrawal notice, each stored with the version of the legal text.
- "du" in the form, "Sie" in the legal texts.

**Modular:** every field lives in one definition, as the booking does today. A new field is one entry there plus
where it goes when the student is created. The knotum API stores the answers in full, so a new field arrives
without a database change.

**knotum API needs:**

- The registration as a process of its own: sent, filled in, taken over, declined, discarded.
- The personal link and a reminder.
- "Create student" creates the student, the payer, contact data, rate and billing mode.
- Creating the sevDesk contact; so far the knotum API can only link one.
- Optional: sending e-mail through Microsoft 365.

**Overview:** key figures from held lessons and billed amounts, per week and month. The data exists after goal 1;
only a query is missing.

**Done when:** a new family goes from the first meeting to its first invoice without a third-party form and
without retyping.

### Goal 5 - Students

**Screens:** C1 to C6: overview, lessons, notes, material, invoices and the lesson window. Mostly views on the data
of goals 1 to 4; new are notes, progress, material links and push to the iPad.

### Goal 6 - Today

**Screen:** A1 today. It combines the other areas and comes last.

## Decisions

Taken by the maintainer on 2026-12-09.

- **Drafts, then sending:** during the trial phase "create invoice" creates drafts only; afterwards the knotum API
  finalises the invoice and sends it through sevDesk.
- **Hosting:** the admin is hosted and public, behind the maintainer's login; no VPN.
- **Combining:** free, as in the mockup. Per payer the maintainer picks the lessons for one invoice and defers the
  rest. Usually that is one lesson after the weekly session, a block when there are several. No setting for it.
- **Credit accounts:** come with goal 1, built in parallel to the rest of billing.
- **Series:** classic Outlook series; pauses remove single occurrences (goal 3).
- **Offered slots:** tentative Outlook appointments; the knotum API records which family a slot was offered to
  (goal 2).

## Next steps

1. **knotum Site:** close the portal stack's PRs and delete their branches; decide `feat/withdrawal-function`
   separately.
2. **knotum API:** review the open branches on the invoice layout and the payment lookup; merge them or take them
   into goal 1.
3. **knotum API spec:** amend `billing.md` with deviations 1 to 5 and 9. Point 2 (sending) supersedes the frozen
   decision B, as the maintainer's deliberate change.
4. **New specs:**
   - knotum Site: the admin app for goal 1.
   - knotum API: Cal.com and the calendar week (goal 2).
   - knotum API: series (goal 3).
   - knotum API and knotum Site: registration (goal 4).
5. **Then** work proceeds in the order above. After billing, the calendar and inbox use independent draft PRs.
   Neither waits for the other. The [inbox spec](../specs/whatsapp-inbox.md) records the shared dependencies.
