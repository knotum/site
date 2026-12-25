# WhatsApp inbox in the admin portal

> Draft, 2026-12-26. S00 in review. No portal implementation or live connection yet.
> This is the Site decision record for E-01 to E-03. Product decisions D1–D15 and phase IDs stay shared with the API.
> [Site Feature #464](https://github.com/knotum/site/issues/464) · [API Feature #501](https://github.com/knotum/api/issues/501)

## Problem and scope

An administrator needs to see who is waiting for a reply, read earlier exchanges and identify an unknown sender.
P0 uses synthetic data. The only write links an unassigned conversation to an existing CRM person. Replies stay in
WhatsApp Business. Follow the [admin design](admin-app.md), [roadmap](../admin/roadmap.md) and [mockup conventions](../admin/mockups/README.md).

| Product decision | Portal consequence                                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D2–D4            | Read messages, including imported context. Only eligible live messages determine the status. Even “Danke” reopens a chat. Viewing it never answers it. |
| D6, D7           | The API links a unique match. Show ambiguous or unknown senders separately. Offer manual assignment with permission. No CRM creation or phone edits.   |
| D8–D10           | The API owns retention. Show an unassigned review when due on day 75, independently of reply status. Site never runs deletion timers.                  |
| D11              | Show one authorized timeline and status per person. A reply on a second linked number counts. Keep different parents separate.                         |
| D1, D5, D12–D15  | Follow-ups, classification, assistant access, briefings, drafting and notifications belong to later work. No composer, sending or calendar access.     |

## Decisions and constraints

| ID   | Date       | Decision and reason                                                                                                                                                      |
| ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E-01 | 2026-12-26 | Add **Nachrichten** at `/admin/nachrichten` under the admin shell. Check access on the server for each entry point. A hidden menu cannot protect a direct URL.           |
| E-02 | 2026-12-26 | Pair list and timeline on desktop. Use one pane at a time on narrower screens to preserve readable messages, selection and keyboard focus.                               |
| E-03 | 2026-12-26 | Fetch on load, explicit refresh, tab return and successful assignment. Avoid overlapping reads. The API computes grouping, totals and reply status once for all clients. |

On 2026-12-26 inspection of [Site main](https://github.com/knotum/site/tree/dacffe677b7025ede43ebe2fde4fa33e3ace8c55) and PR metadata found
the server kit [#400](https://github.com/knotum/site/pull/400), scaffold [#401](https://github.com/knotum/site/pull/401), navigation UI [#404](https://github.com/knotum/site/pull/404), client [#406](https://github.com/knotum/site/pull/406), session [#408](https://github.com/knotum/site/pull/408), renewal [#409](https://github.com/knotum/site/pull/409) and shell [#410](https://github.com/knotum/site/pull/410) still in draft.
Recheck the target base before coding. Reuse the portal and its components. Paths below describe the proposed integration.

## Target structure and API boundary

- `apps/portal/src/app/admin/nachrichten/page.tsx` composes `modules/messaging/`. Register the route in `lib/routes.ts`,
  navigation in `components/layout/navigation.ts` and German copy in `content/`. Keep other unshipped entries hidden.
- **MSG-1** — Call `requireSession({ role: "admin" })` on every page, handler and server action. Use `apiFor(session)` on the server.
  At login and renewal derive `canReadMessaging` from delegated `messaging:read` and `crm:read`, and `canAssignSender`
  from those plus `messaging:assign`. Preserve the billing login minimum. Clear detail when read access ends.
  Never expose tokens to browser code. Use `Cache-Control: no-store` on successes and errors. Keep chat content,
  search text and contact identifiers out of logs, URLs in the portal and telemetry. Use the API error `code` for German messages.
- **MSG-2** — Proposed reads under `/api/v1/messaging` are `GET /conversations?status=open` (omit the filter for **Alle**),
  `GET /conversations/{id}/messages` and `GET /sync`. List and history use `items, total, limit, offset` (50 by default, 100 maximum).
  Render newest activity first in the list. Reverse newest-first history pages for display, prepend older items,
  deduplicate by message ID and restart paging when the head or group changes. Discard late responses for a previous selection.
- **MSG-3** — Search authorized people via `GET /api/v1/crm/parties?type=person&q=…` on the server. Submit `person_id`
  to `PUT /api/v1/messaging/conversations/{id}/sender` using the unassigned row’s `assignment_source_id`.
  Refetch the list and the returned group after success. A different winner gives 409. Re-read before retrying an uncertain write.
- **MSG-4** — Use the released contract in `packages/api-client` and its synthetic stub. Retain all existing billing operations.
  Keep one owner for contract generation, operation timeouts and stub changes. Keep auth and navigation changes coordinated.

## Reproducible view states

Use synthetic input and Europe/Berlin display times. Start at `/admin/nachrichten` with **Offen** selected.
On desktop (1280 × 800), keep the list on the left and show **Chat auswählen** on the right until selection.
On tablet (768 × 1024) and mobile (390 × 844), open a selected row in the same pane. **Zurück zur Liste** restores
the filter, scroll position and focus to the selected row when it still exists. Long messages wrap at every width.

| Setup or action                                                                                                        | Observable state                                                                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Initial request pending, then healthy sync with zero entries                                                           | **Nachrichten werden geladen** changes to **Keine offenen Chats**. **Alle** remains reachable.                                                                            |
| F01 · question at 09:00, preference at 09:01, two views, phone reply at 09:05, question at 09:07, repeated reply event | One open row, then **Beantwortet** under **Alle**, then one open row again. Four messages survive reload. Show label, excerpt, status and time.                           |
| F03 · import an older question, then receive a new one                                                                 | **Nur Verlauf** under **Alle** becomes **Offen**. Show direction, original time, permitted number and history origin. **Ältere laden** preserves reading position.        |
| F07 · parent with two linked numbers and two children                                                                  | Show both permitted `related_students` labels separately from the sender. A reply to the second number closes the first question. Another question reopens one entry.     |
| F08 · link the source of the later reply after the original question                                                   | **Person zuordnen** opens search. **Zuordnung speichern** resolves both entries into one answered chat. Refetch the resulting entry even if it leaves **Offen**.          |
| F10 · cancel assignment, then receive a second unknown source                                                          | Both **Nicht zugeordnet** rows stay distinct. Show **Zuordnung prüfen** only when the API’s `review_due_at` is due.                                                       |
| Empty search, inaccessible person, conflict or timeout                                                                 | Keep the choice on recoverable errors. Show a neutral unavailable result for hidden records. On conflict reload the saved choice without overwriting it.                  |
| Stale sync, incomplete history, unavailable sync or failed read                                                        | Label stale data or gaps, offer **Erneut versuchen** and distinguish unavailable data from an empty inbox. Unsupported media shows a placeholder with time and direction. |
| Billing-only session or permission loss                                                                                | No navigation entry or direct access to private content. A reader without assignment access can read but cannot open the picker.                                          |

## Requirements and test contract

The [test contract](../testing.md) maps MSG-1 to access, MSG-2 to list, history and sync, MSG-3 to assignment and
MSG-4 to the generated client and stub. P0-1 to P0-3 and P0-6 to P0-8 cover API rules, persistence, access and expiry.
P0-4 covers the portal, P0-5 independent acceptance and P0-9 grouping across numbers. API slice IDs refer to the linked API Feature.

### Phase P0 · Design

**S00 – Specify the inbox** (independent, P0-4)

- _Technique_ — Record E-01 to E-03, the states above and MSG-1 to MSG-4 in the [testing guide](../testing.md).
- _Check_ — Walk the desktop and tablet descriptions from loading through empty selection to an answered chat.
- _Tests_ — Documentation only. Compare F01, F07, F08 and F10 with the API examples. No existing tests change.
- [x] A reviewer can distinguish every state and identify the only write.

**S01 – Prepare the mockup** (after S00 and API A00, P0-4)

- _Technique_ — Translate the state table into the existing admin mockup format and map each value to an API field.
- _Check_ — Inspect the three widths above with F03, an empty list, a retry warning and a long German message.
- _Tests_ — Manual scenario review of MSG-2 and MSG-3. No executable changes.
- [ ] The mockup identifies the sender, permitted numbers, children and assignment path with no reply control.

### Phase P0 · Portal

**S02 – Render typed examples** (after S01 and API A01, on a compatible portal base, P0-4)

- _Technique_ — Build `modules/messaging/` with typed synthetic views and shared UI. Keep mocks out of production routes.
- _Check_ — Switch chats, load earlier messages and return to the list by keyboard at all three widths.
- _Tests_ — MSG-2, Vitest and jsdom for ordering, duplicate pages, focus, stale data and media placeholders.
- [ ] A different selection clears old detail and an unavailable source never looks empty.

**S03 – Acquire optional capabilities** (after S00 and API A07, requires session and renewal, P0-4)

- _Technique_ — Extend the server session in `modules/auth/` according to E-01. Request only provisioned grants.
- _Check_ — Open the direct URL with a billing-only session and after a reader loses access at renewal.
- _Tests_ — MSG-1, extend login and refresh tables for billing-only, reader, assigner, scope loss and revocation.
- [ ] Billing still works without messaging grants. Removing assignment alone keeps reads working.

**S04 – Sync the client and stub** (after S00 and API A10, requires the client and a compatible API release, P0-4)

- _Technique_ — Run `pnpm --filter @knotum/api-client sync <tag>` per AD-09. Regenerate types and update timeouts and `stub/`.
- _Check_ — None visible.
- _Tests_ — MSG-4, extend client contract and stub tests for the four operations, no-store, 403, 409 and clean regeneration.
- [ ] The released schema covers messaging and billing. No generated file needs a manual edit.

**S05 – Connect the authorized route** (after S02, S03 and S04, requires the admin shell, P0-4 and P0-9)

- _Technique_ — Register E-01 navigation, mount E-02 views and implement E-03 reads in the server module.
- _Check_ — Open both tabs, load history, return to a stale tab, reload and repeat with a billing-only login.
- _Tests_ — MSG-1 and MSG-2, extend route and navigation tables. Add Playwright against the production build and local stub.
- [ ] F07 shows one row. Denied direct access, no-store, empty and failed sync are verified without a read receipt.

**S06 – Assign a sender** (after S05, P0-4 and P0-9)

- _Technique_ — Add the dialog and scoped server action to the chat header. Recheck access and refresh group membership.
- _Check_ — Compare F08 and F10 in both tabs before and after reload, including cancellation and a competing assignment.
- _Tests_ — MSG-3, Vitest and Playwright for no match, invalid input, denial, cancel, identical retry, 409 and lost response.
- [ ] Assignment resolves to one row. Cancel leaves data unchanged. No retry overwrites a concurrent winner.

**Q00 – Independently review the offline inbox** (after API A10 and S06, P0-5 and P0-9)

- _Technique_ — Compare the released client, stub and disposable local API with synthetic data in an independent review.
- _Check_ — Walk F07–F10 and F16 on desktop and tablet. Switch accounts and inspect a sync failure.
- _Tests_ — Rerun MSG-1 to MSG-4 and compare F01–F16 at their assigned layers. Record skips and version anchors.
- [ ] Counts match across layers. No cross-session content, external calls, real data, messages sent or receipts.

## Order and phase boundaries

S01, S03 and S04 can proceed independently as their prerequisites land. S02 can use typed views while a release is pending.
Recheck the optional scope provisioning model with the API before S03. Follow [AGENTS.md](../../AGENTS.md) for checks and review.
Use evidence review for S00–S01 and independent deep review for S02–S06 and Q00. P1-1 to P1-3 require a separate pilot
decision. P2 and later work do not grant any access through this portal feature.
