# WhatsApp inbox in the admin portal

> Draft amended 2026-12-26. S00 in review. No shipped screen, connected number or new grant.
> [Site Feature #464](https://github.com/knotum/site/issues/464) · [API Feature #501](https://github.com/knotum/api/issues/501) · [API spec PR #502](https://github.com/knotum/api/pull/502)

## Purpose and ownership

An administrator sees who is waiting, reads the conversation and can finish a request settled by phone.
Replies stay in WhatsApp Business. Viewing a chat sends no receipt and changes no status.
P0 lets the administrator assign an unknown sender to an existing CRM person, mark an open request
**Erledigt**, undo a local resolution and confirm a gap review. All four actions stay in knotum.
Use synthetic data for one business connection through Q00. No provider account or test number is required.

[Roadmap goal 7](../admin/roadmap.md#goal-7---whatsapp-inbox) follows billing alongside the calendar.
The [admin design](admin-app.md) and [mockup conventions](../admin/mockups/README.md) apply.
This is the decision record for E-01 to E-06. The API owns D1–D17, P0 requirements, status rules,
timestamps, identity, deadlines, errors and all counts. Use the [canonical API proposal][api-spec] and
[shared cases][cases] in `knotum/api` (`docs/specs/whatsapp-inbox.md` and `docs/specs/whatsapp-inbox-cases.json`).
Merge the API proposal first. Pin the reviewed cases to an API commit for mockups and to the corresponding
release for integration. Record the version in the PR. Never fetch a moving branch at runtime or in tests.

## Site decisions

| ID   | Date       | Decision and reason                                                                                                                                                   |
| ---- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-01 | 2026-12-26 | Add **Nachrichten** at `/admin/nachrichten` under the admin shell. Gate navigation and every server entry point separately to protect direct visits.                  |
| E-02 | 2026-12-26 | Prioritize desktop and landscape iPad from 1024 px. Keep narrower widths usable per AD-19. A dedicated mobile app is separate future work.                            |
| E-03 | 2026-12-26 | Refresh on entry, manual request, tab return, successful write and every 60 seconds while visible. Show the data timestamp so an idle screen cannot imply fresh data. |
| E-04 | 2026-12-26 | Keep **Erledigt** distinct from **Beantwortet**. Allow undo from **Alle**. Preserve follow-ups. A new question reopens the chat.                                      |
| E-05 | 2026-12-26 | Keep a gap warning visible until explicit review. Retain the gap in sync history because review cannot prove delivery.                                                |
| E-06 | 2026-12-26 | Allow parallel reads through a server POST handler within the inbox so a slow refresh cannot block a write. Keep only the current view in memory.                     |

## Target structure and access

The [baseline](https://github.com/knotum/site/tree/dacffe677b7025ede43ebe2fde4fa33e3ace8c55) predates the new portal.
Check the actual base against the [client](https://github.com/knotum/site/pull/406),
[session](https://github.com/knotum/site/pull/408), [renewal](https://github.com/knotum/site/pull/409) and
[shell](https://github.com/knotum/site/pull/410) before implementation.

- Compose `modules/messaging/` from `apps/portal/src/app/admin/nachrichten/page.tsx`. Register the route in
  `lib/routes.ts`, the entry in `components/layout/navigation.ts` and German wording in `content/`.
  Show the entry only when its own route ships and the current session can read it. Calendar rollout is independent.
- Preserve the billing login minimum. The server requests only provisioned optional grants from its configured
  portal client profile, defaulting to billing and CRM alone. Check the client grants before enabling the profile.
  On `invalid_scope` during login with optional grants, retry once with the explicit billing and CRM minimum.
  Never send an empty scope set or retry a credential failure. Count only the final login outcome once.
  Derive effective capabilities from `/auth/me` at login and renewal. Newly granted rights beyond the original
  session require a new login.
- Call `requireSession({ role: "admin" })` on each page, handler and server action. Use `apiFor(session)` on the
  server with a live password session. Reading needs both `crm:read` and `messaging:read`. Assignment additionally
  needs `messaging:assign`. Resolution, reversal and gap acknowledgement additionally need `messaging:resolve`.
  Check the two grants independently. On loss of a grant close its controls. On session expiry or read loss
  clear all rows, detail, search, warnings and counts, discard in-flight results and deny access.
- Use `Cache-Control: no-store` on success and errors. Keep credentials server-side. Return only authorized
  display data and opaque action references. Keep identifiers, message contents and queries out of portal URLs,
  logs, browser storage and telemetry. Render untrusted text as text. Use API error `code` for German messages.

## Reading the inbox

The following operations sit under `/api/v1/messaging`. The current session's server client performs each read.
Render the initial lists and filters in a Server Component per AD-13. E-06 is a narrow exception for selection,
search, paging and refresh. Pass parameters in the request body to a session-checked, read-only POST route
handler with `no-store`. Keep loaded pages only in memory for the active view. Never populate a client cache.
Discard results for previous sessions, filters or selections. Coalesce E-03 triggers and pause polling in hidden tabs.
Automatic checks, including any token renewal they trigger, must verify the session without advancing its
idle clock. After 24 hours without user activity, clear the view and require login.

| View                                      | Read                                  | Presentation                                                                                                                                                  |
| ----------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Offen** (default)                       | `GET /conversations?status=open`      | Longest wait first. Show **Wartet seit** using `waiting_since`. A follow-up question does not reset the clock.                                                |
| **In WhatsApp prüfen** (within **Offen**) | `GET /conversations?needs_check=true` | Show non-open chats with actionable uncertainty separately. Use this page's `total` for the section count.                                                    |
| **Alle**                                  | `GET /conversations`                  | Latest activity first. Include **Beantwortet**, **Erledigt** and **Nur Verlauf**.                                                                             |
| **Zuordnung prüfen**                      | `GET /conversations?review_due=true`  | Use `review_due_count` from sync. Include answered and resolved rows when due. Show the API's `expires_at` when present. Never infer it from `review_due_at`. |
| Selected group                            | `GET /conversations/{id}/messages`    | Use the opaque group ID. Show direction, Berlin time, source label, origin and text or a media placeholder.                                                   |
| Coverage                                  | `GET /sync-status`                    | Display `succeeded_at` as the last successful check when available. Indicate the history state, coverage boundary, gaps and warnings separately.              |

Page lists and messages with `items`, `total`, `limit` and `offset` (50 by default, 100 maximum).
Keep the opaque `X-Inbox-Revision` header for each paged result. Only join pages of the same view and revision.
If a revision changes, discard the mismatched page and restart that view at offset zero, even when the head
and total match. Treat a missing revision as a failed read. Reverse newest-first history pages for display,
prepend older messages by stable message ID and preserve the visible scroll anchor when possible.
Refresh selection after regrouping using the resulting group ID. Never reuse the previous person's detail.

Send each filter on its own. Show `Entry.warnings` as labels on affected rows and in detail, including open rows.
A post-launch question seen only in history during a gap can appear under **In WhatsApp prüfen** even
when the chat is **Beantwortet**. Use the API's result after confirmation of the message or review of that gap.
Do not change status locally. The open and needs-check sections share one `X-Inbox-Revision`. Compare it before
showing either section, even if both are empty. On mismatch restart both at zero. Keep offsets separate.

Only show **Keine offenen Chats** after successful empty reads of both default sections with a healthy
connection and a last check time. `not_connected` shows **Nicht verbunden**. For `partial`, `disconnected`
and `failed` show the gap, disconnection or error even at zero rows. A failed
fetch offers **Erneut versuchen**. Mark any still authorized retained view as stale. With no valid check
time show **Stand unbekannt**. A quiet account alone is no failure.

## Local actions

Each confirmed server action checks access again, performs one write and refreshes the view per AD-13.
Disable repeat submission while pending. Never automatically repeat a write after 409, timeout or 5xx.

- **Person zuordnen.** For an unassigned entry use its single source. Search via the existing server-side
  `GET /api/v1/crm/parties?type=person&q=…`. Show a permitted distinguishing detail before confirming similar
  names. Allow cancellation when uncertain. **Zuordnung speichern** calls `PUT /sources/{source_id}/person`
  with `person_id` and the selected source's `version` as `expected_version`. Never create a person, edit
  a phone number or silently replace a saved link.
- **Erledigt.** Offer only on an open request whose latest uncovered input (`latest_incoming_id`) is visible. Submit
  `PUT /conversations/{id}/resolution` with that entry's `latest_incoming_id` as `through_message_id` and
  `revision` as `expected_revision`. Explain that this closes the entire open turn through that message.
  Capture both values together. Never substitute a later revision during background refresh. A concurrent new question stays open.
- **Erledigt rückgängig machen.** Offer under **Alle** without a time limit while the chat is `resolved`
  and `undoable_resolution_id` identifies the latest effective resolution. Capture that ID and the reviewed
  revision together. Call `PUT /conversations/{id}/resolutions/{resolution_id}/reversal` with `expected_revision`.
  Show the recomputed status and `waiting_since`. A stale action cannot undo a different resolution.
- **Lücke geprüft.** Display each gap's `start`, `end` and review state from `acknowledged_at`.
  Only allow confirmation after the gap ends and the administrator checks WhatsApp. Submit
  `PUT /gaps/{gap_id}/acknowledgement` using the gap's `id` in the path and its `version` as `expected_version`.
  Use the returned `Sync`. On conflict or an uncertain result reload `GET /sync-status` and find the same gap
  before offering another decision. Time, reconnect and recovery never dismiss a gap warning automatically.
  Keep reviewed intervals in history. Review changes no chat status and clears no other gap or active fault.
  A changed interval or newly discovered unverified input can require a fresh review. Identical replay cannot.
- **Conversation outcomes.** Use the returned group after success. On conflict or uncertain delivery, look up the original
  source with `GET /conversations?source_id=…` alone. Reload the current group, person and timeline even if
  the entry left **Offen** or moved beyond the first page. Capture the reviewed message's source
  for resolution and one of the reviewed group's sources for reversal. If regrouping changed the target,
  require a fresh selection. Show the current outcome under **Alle** where
  needed. An unavailable source clears detail. A failed lookup leaves the outcome unconfirmed. Require a new
  explicit decision before another write.

## Reproducible view states

Use synthetic examples at 1280 × 800 and 1024 × 768. Start with **Nachrichten werden geladen**, then a list
on the left and **Chat auswählen** on the right. Show sender, excerpt, activity and status in each row.
Display times in Europe/Berlin. Wrap long text. Where panes must stack, **Zurück zur Liste** restores the
filter, position and focus to the row or list heading.

| Example                      | What the administrator sees                                                                                                                                                                                                  |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01, F02                     | A 09:05 reply cannot close the 09:07 question. The wait starts at 09:07. Two views and a replay leave four messages.                                                                                                         |
| F03, F05, F14, F26           | Older history is context. Overlapping copies appear once. **Ältere laden** preserves reading position. Live evidence or verified recovery in a known gap can promote a post-launch observation.                              |
| F07–F09, F16                 | One parent with two linked numbers and two children gets one row. Show full student names separately. A reply via the second number counts. The other parent stays separate.                                                 |
| F08, F10, F23                | A successful link can merge two rows into one answered entry. A lost response reveals the saved choice on reload. Cancel leaves unknown senders distinct.                                                                    |
| F22 · Number removed         | Retain earlier history with its person. New activity from the removed number needs review. A unique new number can join the existing group.                                                                                  |
| F17, F18 · Manual resolution | A request settled by phone leaves **Offen**. A replay stays resolved. A fresh “Danke!” or a standalone emoji reopens it.                                                                                                     |
| F19, F20 · Reactions         | A confirmed outgoing 👍 (including skin tones), ❤️ or ✅ can answer the targeted turn. A later question stays open. Other outgoing and all incoming reactions leave status alone.                                            |
| F21 · Edits and withdrawals  | An edit creates no new question. A withdrawal removes the content and refreshes status. Show a timed placeholder for unavailable media. Never infer a reply from an automatic notice.                                        |
| F24 · Concurrent update      | The first page shows A, B. The next revision is A, C, D, E. The refreshed view includes C and discards B even with the same total.                                                                                           |
| F25 · Due review             | An unknown sender appears under **Zuordnung prüfen** on day 75 even when answered. The first import grants at least 15 days to review old unassigned chats before expiry. The API computes deadlines. P0 never deletes data. |
| F27 · Undo                   | Undo restores the original wait for uncovered messages. A racing question invalidates a stale reversal.                                                                                                                      |
| F28 · Gap review             | A gap stays prominent until explicitly reviewed. A new gap needs its own review.                                                                                                                                             |
| F29 · Unconfirmed input      | Even with zero open chats the uncertain row appears in the default view. Verified recovery can move it to **Offen**.                                                                                                         |
| F30 · Late assignment        | Show the API deadline after assignment. The initial grace period survives without restarting.                                                                                                                                |
| F31 · Late question          | Require the older uncovered question to be visible before allowing completion. A newer, already covered message cannot substitute for it.                                                                                    |

## Planned test contract

At the first implementing slice, add the relevant rows under Messaging in the portal's [test contract](../testing.md)
before adding tests. Preserve the existing portal index, login and billing rows. The API tests the domain rules.
Site tests what is displayed and sent. F32–F34 exercise reactions, revocation and ownership
boundaries at the API layer. Each assertion belongs at the cheapest layer that observes it.

| ID         | Guarantee                                                                                                                                                                  | Layer                                                |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| SITE-MSG-1 | Optional grants preserve billing. Polling cannot extend idle sessions. Session loss removes private data. Direct access and each action require current rights.            | Logic for grants, Page for route checks              |
| SITE-MSG-2 | Returned groups, waiting time, review counts and coverage are shown faithfully. Stale responses, changed pages and interrupted reads cannot silently replace or omit data. | Component for state, Page for navigation             |
| SITE-MSG-3 | Assignment, resolution, reversal and gap review affect only the reviewed target. Cancellation, conflict and lost responses cause no unintended second write.               | Logic for outcomes, Page for actions                 |
| SITE-MSG-4 | Released client and stub support seven messaging operations, revision headers and existing CRM and billing operations. Access remains server-side.                         | Logic for client and stub, Page for browser boundary |

## P0 · Offline delivery

**S00 – Specify the inbox** (P0-4, coordinated with API A00)

- _Technique_ — Record E-01 to E-06 here and goal 7 in the roadmap. Compare the proposed actions and test layers with the API.
- _Check_ — Walk the states above from list to history, assignment, resolution and interrupted sync.
- _Tests_ — Documentation only. Compare the shared examples and review dependencies. No existing tests change.
- [x] A reviewer can identify all four writes, their recovery rules and the limits of the inbox.

**S01 – Prepare the mockup** (after S00 and API A00, P0-4)

- _Technique_ — Use the admin mockup format and map each displayed value to the agreed contract.
- _Check_ — Inspect the two target widths with history, a due review, undo, empty results, an uncertain chat and gaps before and after review.
- _Tests_ — Manual review of SITE-MSG-2 and SITE-MSG-3. No executable changes.
- [ ] The administrator can identify the sender, students and available actions without a reply control.

**S02 – Render typed examples** (after S01 and API A00 on a compatible portal base, P0-4)

- _Technique_ — Build isolated views in `modules/messaging/` from typed synthetic examples and shared UI. No production route.
- _Check_ — Switch chats, load older messages and return by keyboard. Check narrow widths remain usable.
- _Tests_ — SITE-MSG-2 component tables for focus, late pages, same-total revision change, recovery between two empty section reads, placeholders and F27–F30 display states.
- [ ] Switching chats clears old detail. A changed revision restarts paging and leaves no missing row.

**S03 – Acquire optional capabilities** (after S00 and API A07 with session and renewal, P0-4)

- _Technique_ — Extend `modules/auth/` and the server profile without changing the billing login minimum.
- _Check_ — Sign in with billing only, then inspect an authorized session before and after renewal.
- _Tests_ — SITE-MSG-1 login and renewal tables for missing, partial and revoked grants. A stale profile falls back once without a failed login count.
- [ ] Losing one write grant preserves the other and authorized reads. A billing-only login succeeds.

**S04 – Sync the client and stub** (after S00 and API A10 with client and compatible API release, P0-4)

- _Technique_ — Run `pnpm --filter @knotum/api-client sync <tag>` per AD-09. Refresh timeouts and `stub/`. Pin the cases.
- _Check_ — None visible.
- _Tests_ — SITE-MSG-4 client and stub tables for seven operations, headers, failed sync, 403, 409 and clean regeneration.
- [ ] The released schema covers messaging and billing. No manual edit to generated files is needed.

**S05 – Connect the authorized route** (after S02, S03 and S04 with admin shell, P0-4 and P0-9)

- _Technique_ — Register E-01 navigation and mount E-02 views. Implement E-03 and E-06 with the server module. Cross-link E-06 from AD-13 and document the idle rule in the session contract.
- _Check_ — Visit the same URL with access, after revocation and with billing only. Check all three tabs, both default sections and refresh.
- _Tests_ — SITE-MSG-1 and SITE-MSG-2 route and navigation tables. With a fake clock, polling alone for 24 hours must clear the view. Playwright with the built portal and stub keeps IDs out of the URL while paging.
- [ ] A hidden tab makes no periodic calls. Direct visits enforce access. Neither viewing nor refreshing sends receipts.

**S06 – Assign, resolve, undo and review gaps** (after S05, P0-4 and P0-9)

- _Technique_ — Gate the four server actions by capability. Reconcile results by source or gap ID.
- _Check_ — Try a namesake, cancel, link, resolve, undo and review an ended gap. Receive a new question during submission.
- _Tests_ — SITE-MSG-3 outcome tables including F31 and Playwright for denial, empty search, competing winner, stale revision and lost response. Verify a write reaches the stub during a stalled refresh.
- [ ] No action overwrites newer decisions. Each refresh finds the correct group even outside **Offen**.

**Q00 – Independently review the offline inbox** (after API A10 and S06, P0-5 and P0-9)

- _Technique_ — Compare API A10 evidence with the released client and stub. Agents use only the portal with its stub per AD-20. The maintainer performs any direct local API walkthrough with synthetic data.
- _Check_ — Walk F07–F10 and F16 at both target widths. Switch accounts, resolve and undo a request, then review one of two gaps.
- _Tests_ — Compare F01–F34 at their assigned layers with SITE-MSG-1 to SITE-MSG-4 evidence. Record versions, missing cases and skips.
- [ ] Counts match across layers. No cross-session content, external calls, real data, messages sent or receipts.

## Order and later phases

Coordinate session and navigation changes with calendar work. Serialize test-contract edits, generated client,
timeouts and stub changes across both features. S01, S03 and S04 can proceed as their prerequisites land.
Follow [AGENTS.md](../../AGENTS.md). Use independent deep review for permissions and sensitive data.

Finish Q00 offline. Only then select the provider and obtain approval for V00b. The maintainer tests a
separate approved number with synthetic contacts before API W01. After integration, the maintainer runs the separately
approved M01 end-to-end pilot on a test number. Neither trial authorizes use of the existing business number. Connecting it needs
separate approval, a populated billing CRM and the P1 correction, privacy and retention checks, including
the [published policy](../../packages/documents/content/datenschutz.md).
Import all available individual history with approval, including unknown senders. Show incomplete or declined imports.
A later resync cannot restart the grace period. Expiry removes messages from knotum only. No sending, receipts,
group sync, CRM edits or forwarding by email.

P2 may classify requests with manual override. A separately approved, revocable read path may let a personal assistant
review all retained chats for commitments and one daily briefing. Treat message content as untrusted input.
The assistant receives separate permission and cannot send messages or change CRM data. No portal credentials
pass to the assistant. Reminders, proposed replies and a separate mobile app are outside this release.

Future human messaging needs its own scope and approval. Allow composition from **Alle** or **Neue Nachricht**
even without an open conversation. The administrator chooses a CRM person and explicitly selects the
destination number. A shared timeline cannot determine the recipient on its own.

[api-spec]: https://github.com/knotum/api/blob/2fc2a8bbac1667fc42f851d4717cd0824927aaff/docs/specs/whatsapp-inbox.md
[cases]: https://github.com/knotum/api/blob/2fc2a8bbac1667fc42f851d4717cd0824927aaff/docs/specs/whatsapp-inbox-cases.json
