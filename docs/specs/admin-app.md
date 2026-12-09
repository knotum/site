# Spec: Admin app (goal 1: billing and invoices, hosted, login through the site's server)

> Status: Draft, 2026-12-09 - no slice started. Can start now: S1, S2a, S2b, S3, U1 to U4 and S4's generator.
> Waits for answers: S4's runtime client for Q6, S5 for Q2 and Q7, every billing slice for Q1 (a knotum API release
> carrying `/billing`; the latest, 0.6.0, has none), L5 for Q8, L6 for Q9 to Q11, L11 for Q12, I4 for Q13, L10 for
> Q14, G1 for Q2 to Q5. Every screen slice also waits for the knotum API operation it names under _Timeline_.
> Builds on the maintainer's [roadmap](../admin/roadmap.md) (goal 1, decisions of 2026-12-09) and the
> [mockups](../admin/mockups/README.md) A2, A3, A4 and B4; on the knotum API's [`billing.md`][billing], the BFF
> contract in [`user-authentication.md`][auth] and [ADR 0001][adr-0001]; on
> [`foundation-refactor.md`](foundation-refactor.md) for module rules, `@knotum/ui` and tokens. Of that spec's phase F
> it decides auth, session store, domain, OpenAPI sourcing, status colours, analytics, typography density and the API
> mock; a family portal stays out. The two ideas the roadmap brings back (a generated client, the login through the
> site's server) are decided anew here (AD-08, AD-09, Q2, Q6); no other decision of the discarded admin-helper spec
> (#269) applies. This spec is the decision record for the admin app.

## Problem statement

Billing runs outside knotum today: lessons are counted in a separate time tracker and invoices are written in
sevDesk by hand. The knotum API holds lessons, rates, payers and the calendar import on `main` (not yet released) and
specifies the invoice flow (`billing.md` SF5 and SF6, not built yet). Goal 1 replaces the time tracker. On this side
nothing exists for it:

- **No admin.** `main` holds only the website. The earlier portal stack (#269 to #300) ran only locally and had no
  design of its own; the roadmap discards it.
- **No API client and no login.** Nothing on `main` calls the knotum API or holds a person's session.
- **No admin components.** `@knotum/ui` has no table, app shell, checkbox, pager, meter or status tones, and its
  type scale is set for the website.
- **The mockups leave gaps a build cannot guess:** no check before "Rechnung erstellen", no opener for A4 and B4, no
  way to leave a lesson out of an invoice, no draft state in A3, and a "Betrag" field where the API takes a rate.
  _Decisions_ closes them or asks.

## Goals

1. A hosted admin app, public behind the maintainer's login, usable on a desktop and on an iPad in landscape.
2. The login runs through the site's server: no token reaches the browser, which holds one session cookie.
3. A typed client generated from a pinned `openapi.json`; contract drift fails a check, not a click.
4. A2: not-confirmed lessons, one block per payer, the "edit lesson" popover, deferring, and "create invoice" with
   a check against the API's preview.
5. A3: the invoice list with filters, search and 50 per page, the detail, and the recordings the API supports.
6. A4 and B4 as dialogs; B4 without replacement slots.
7. Every amount, sum, count, balance and suggestion on screen comes from the API.

**Done when** (roadmap): a month runs in parallel to the time tracker without a difference, and the invoices in
sevDesk look like today's. Then the time tracker is switched off.

## Non-goals

- The other screens (A1, B1 to B3, C1 to C6, D1, D2); their navigation entries stay hidden until their goal ships.
- Replacement slots in B4 (goal 2) and "Serie ab hier pausieren" (goal 3).
- Push to the iPad (goal 5); an installable app and offline use (no goal yet).
- A family login or portal.
- Money logic in the site: no rate resolution, no sums, no 24-hour rule, no hours derived from a balance.
- Writing to sevDesk or the calendar from the site; both stay the API's.
- Creating and editing students, payers, rates and sevDesk links (goals 4 and 5).
- A dark theme and analytics.

## Decisions

| #     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Date                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| AD-01 | The admin is hosted and public, behind the maintainer's login; no VPN.                                                                                                                                                                                                                                                                                                                                                                                             | 2026-12-09, maintainer (roadmap)        |
| AD-02 | The portal stack is discarded and the admin built anew from the mockups.                                                                                                                                                                                                                                                                                                                                                                                           | 2026-12-09, maintainer (roadmap)        |
| AD-03 | The site computes nothing: amounts, sums, counts, balances, hours left, dates a credit lasts until and the cancellation suggestion come from the API. Formatting cents, minutes and Berlin dates is display, not computing.                                                                                                                                                                                                                                        | 2026-12-09, maintainer (roadmap)        |
| AD-04 | During the trial phase "create invoice" creates drafts; afterwards the API finalises and sends. The switch is the API's; the admin labels its buttons after the mode the API reports (A-B10).                                                                                                                                                                                                                                                                      | 2026-12-09, maintainer (roadmap)        |
| AD-05 | Combining is free: per payer the maintainer bills the lessons picked and defers the rest; no setting.                                                                                                                                                                                                                                                                                                                                                              | 2026-12-09, maintainer (roadmap)        |
| AD-06 | Binding in the mockups: data, flows, columns, states and dialogs; wording, rounding and pixel values are refined in code on `@knotum/ui`. Where sample data breaks a fixed rule of the mockups README, the rule wins: A2's rows show full names.                                                                                                                                                                                                                   | 2026-12-09, maintainer (mockups README) |
| AD-07 | A separate Next.js app `apps/admin` (`@knotum/admin`) with its own image, container and host, not a route of `apps/marketing`: its own cookie scope, CSP and `noindex`, no Umami, and its own container, so an admin failure or restart never takes the website down. How the two ship is Q5.                                                                                                                                                                      | 2026-12-09, this spec; release Q5       |
| AD-08 | Backend-for-frontend after the API's BFF contract ([_Session_](#session)): an opaque session id in a host-only cookie, tokens in a server-side store, refresh single-flight, logout revokes with the client that logged in. The store's persistence is Q2.                                                                                                                                                                                                         | 2026-12-09, this spec; store Q2         |
| AD-09 | `packages/api-client` (`@knotum/api-client`, server-only) generated with `openapi-typescript` from an `openapi.json` vendored from an API **release tag**, never a branch. The runtime library is Q6.                                                                                                                                                                                                                                                              | 2026-12-09, this spec; runtime Q6       |
| AD-10 | The domain-free server helpers both apps need move from `apps/marketing` into `packages/server` (`@knotum/server`): `createLogger`, `loggable`, `compact`, `clientIdFromHeaders`, `createSweeper`, `createRateLimiter`. The booking keeps its limiter instance, `ANTI_SPAM`, `maskEmail` and its log; `lib/env.ts` and `lib/health.ts` stay one copy per app, as their schemas differ.                                                                             | 2026-12-09, this spec                   |
| AD-11 | Admin components go into `@knotum/ui` without a new runtime dependency, extending what exists: status tones on `Tag`, `NavLink` variants for the side navigation and the filter tabs, a native checkbox, the defer menu as a popover with buttons, native date and time inputs (the iPad's own pickers).                                                                                                                                                           | 2026-12-09, this spec                   |
| AD-12 | Routes follow the navigation labels: `/abrechnen` (A2), `/rechnungen` (A3, state in search params), `/login`; `/` redirects to `/abrechnen` until A1 exists. The navigation model holds all seven entries with their goal and renders only shipped ones.                                                                                                                                                                                                           | 2026-12-09, this spec                   |
| AD-13 | Reads are Server Components per request through the session's client; each write is a server action calling one API operation and then `refresh()`. No client-side data cache, no optimistic amounts.                                                                                                                                                                                                                                                              | 2026-12-09, this spec                   |
| AD-14 | "Rechnung erstellen" opens a check: the API's preview with positions, total, blockers and warnings. Confirming sends the selection with the preview's fingerprint; `preview_outdated` reloads the check and never creates (roadmap deviation 2, `billing.md` PD2).                                                                                                                                                                                                 | 2026-12-09, this spec                   |
| AD-15 | A checkbox per row of a payer block leaves a lesson out of the invoice (default: all in); a left-out lesson stays open in the block. With a partial selection the block's button drops its sum, and the check shows the preview's total.                                                                                                                                                                                                                           | proposed, Q8                            |
| AD-16 | Openers: A2's header gets "Termin eintragen" (A4); "Absage < 24 h" on a not-confirmed lesson and "Absage eintragen" in the popover open B4 for that lesson. B4 replaces the mockup's one-click "Absage < 24 h", because deviation 4 needs kind and time. Whether B4 also opens for an upcoming lesson in goal 1 is Q9.                                                                                                                                             | 2026-12-09, this spec; Q9               |
| AD-17 | The popover and A4 edit the lesson's own rate per hour, not an amount; "Betrag" is the API's amount, read-only (`billing.md` PD3: no flat price per lesson), and hidden for an unsaved change until the API quotes it (A-B5). Duration in quarter hours: the chips 30, 45, 60, 90 plus a field for any other quarter hour; "Ende" follows from start and duration.                                                                                                 | 2026-12-09, this spec                   |
| AD-18 | A3 shows drafts (chip and tab "Entwürfe" while any exist) and offers per state only the actions the API supports ([A3](#a3-rechnungen)). Resend, reminder and cancelling from the admin are Q13.                                                                                                                                                                                                                                                                   | 2026-12-09, this spec; Q13              |
| AD-19 | Light theme only: no `ThemeProvider` (its inline script would need the CSP nonce, and the light tokens sit on `:root`). Designed for 1024 px and wider (iPad landscape, desktop); narrower widths stack the navigation above the page and stay usable.                                                                                                                                                                                                             | 2026-12-09, this spec                   |
| AD-20 | Agents never run the admin against a real API or sevDesk. Tests use a standalone HTTP stub typed against `@knotum/api-client`'s `paths`, fed by one synthetic fixture module that component tests read too. Not MSW, as `foundation-refactor.md` chose in July: the production server under Playwright is a separate process MSW cannot intercept. The maintainer checks against the stub or a local API (`just seed-demo`; from SF5-4 also `SEVDESK__MODE=fake`). | 2026-12-09, this spec                   |
| AD-21 | The admin uses the existing type scale: body `text-small`, metadata `text-caption`, page title `text-h4`, region headings `text-title`; no new size tokens in goal 1. Reason: the mockups are denser than the website, and a size outside the scale is a ratcheted bypass.                                                                                                                                                                                         | 2026-12-09, this spec                   |

## Rules of the arc

- **Tokens stay on the server.** No access token, refresh token or client secret in HTML, the RSC payload, a client
  component's props, a log line or browser storage. Only `modules/auth/server` and `@knotum/api-client`'s
  `service-token.ts` (both server-only) hold them. `requireSession()` returns a frozen `{ userId, partyId, roles }`;
  the tokens stay in the store, marked with React's taint API (`experimental.taint`) as a second guard.
- **Every page, route handler and server action checks the session itself.** `proxy.ts` only redirects early, and a
  layout does not re-render on client navigation (Next's authentication guide, "Layouts and auth checks").
- **Fail closed on the API.** Token and `/auth/me` bodies are parsed with `zod/mini`; every call has `redirect:
"error"`, `cache: "no-store"` and the timeout of its operation; an answer off the contract is an error state, never a
  default.
- **Branch on the error `code`**, never on `detail` (the API's ADR 0006); each code a screen meets has its German
  message in `content/` ([_Error codes_](#error-codes)).
- **Never retry a write blindly.** After a timeout or a 5xx on a write, re-read; an invoice in `unknown` is resolved
  by `reconcile` (`billing.md`, "Create").
- **Money is shown, not computed** (AD-03): one formatter for cents, one for minutes, no arithmetic on amounts; an
  amount the API does not send is not shown.
- **Full names** of students and payers everywhere; **no help text** in the interface (mockups README).
- **No personal data in logs.** One `[auth] <outcome>` line per login attempt and one `[admin] <operation>
<outcome>` line per write, with ids only: no name, e-mail, note or amount.
- **The contract comes from a release.** `openapi.json` is synced from an API release tag only; a screen slice
  starts once its operation is in a released contract.
- **Module rules** of `AGENTS.md` hold in `apps/admin` (`moduleBoundaries`); `packages/server` and
  `packages/api-client` use `packageBoundaries`.

## Target shape

```text
apps/admin/                           @knotum/admin, Next.js 16; dev port 3001, Playwright 3101 (package.json, playwright.config.ts)
  public/                             favicon and icons (the Dockerfile copies public/)
  src/
    app/
      layout.tsx                      fonts before globals.css; await connection(): every route dynamic (CSP nonce)
      (app)/layout.tsx                AppShell, requireSession()
      (app)/abrechnen/page.tsx        A2
      (app)/rechnungen/page.tsx       A3: ?status, ?q, ?seite, ?rechnung
      (app)/rechnungen/[id]/rechnung.pdf/route.ts   requireSession(), streams the API's PDF (A-B12), no-store
      login/page.tsx                  works before hydration
      error.tsx, global-error.tsx, not-found.tsx    on @knotum/ui/layout/status-page
      health/route.ts
      robots.ts                       disallow all
      page.tsx                        redirect to /abrechnen
    proxy.ts                          CSP nonce; redirect without a session cookie
    instrumentation.ts                env check at start
    modules/
      auth/                           session store, login, logout, refresh, throttle, log; apiFor(session)
      lessons/                        not-confirmed rows, popover, A4, B4
      billing/                        payer blocks, deferral, check and create, credit card, manual and prepaid blocks
      invoices/                       list, filters, detail, recordings, the A2 open-invoices box
    components/layout/                navigation model, page header
    content/                          all visible text, German; a message per error code
    lib/                              env, format (cents, minutes, Berlin dates), routes, health
  e2e/                                Playwright against the production build and the stub
packages/api-client/                  @knotum/api-client, server-only
  contract/openapi.json               vendored from an API release tag
  contract/source.json                { tag, sha256 }
  src/schema.ts                       generated, never edited
  src/index.ts                        createKnotumApiClient({ baseUrl, fetch }); timeouts per operation
  src/service-token.ts                client_credentials token, cached per client id; takes id and secret as arguments
  stub/                               the synthetic API for e2e (admin, later the website's registration form)
  scripts/sync.ts, scripts/generate.ts
packages/server/                      @knotum/server, server-only, domain-free (moved from apps/marketing)
  src/log.ts, src/client-id.ts, src/rate-limit.ts (+ forgive), src/sweeper.ts
packages/ui/src/                      extended: primitives/tag (status tones), primitives/link (NavLink side, tab),
                                      forms/choice-chips (segmented), forms/field (search icon slot);
                                      new: forms/checkbox, shell/app-shell, shell/side-nav, data/table, data/pager,
                                      data/meter; status colour tokens
packages/config/next/                 security headers shared by both apps
packages/config/eslint/               envAccess() beside moduleBoundaries, used by both apps
```

### Session

The API's BFF contract (`user-authentication.md`, "BFF contract") fixes most of it; this spec fixes the rest.

- **Cookie:** `__Host-knotum-admin` in production, `knotum-admin` in development (cookies ignore ports, and the
  website shares `localhost`); `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production, no `Domain`. The value is
  32 random bytes (base64url), new at every login; `Max-Age` is the login response's `refresh_expires_in`.
- **Store:** a `SessionStore` interface; v1 keeps sessions in process memory on `globalThis` under a `Symbol.for`
  key (Next bundles server code more than once); one replica. A restart ends every session (Q2).
- **Login:** `POST /api/v1/auth/token` (`grant_type=password`, client by HTTP Basic), then `GET /api/v1/auth/me`.
  Only role `admin` with `billing:read`, `billing:write` and `crm:read` gets a session. `invalid_grant`,
  `invalid_scope` and a login without the admin role show the same neutral message and count against the throttle;
  each is logged as its own outcome, and a session of another role is revoked after the response (`after()`). Only
  `invalid_client` and `unauthorized_client`, checked before the password, show "not available". The form caps the
  e-mail at 254 and the password at 128 characters, as the API does. A login that carries a session cookie deletes
  and revokes that session first.
- **After login** always `/abrechnen`; a return path only when it equals a route of `lib/routes.ts`.
- **Refresh:** when 60 s or less are left, single-flight per session. `invalid_grant` ends the session; a timeout or a
  5xx ends it too and revokes with the refresh token it held. Each refresh re-reads `/auth/me`; a lost role ends the
  session.
- **Lifetime:** 24 hours without a request end the session; it never outlives `refresh_expires_in`. Both are enforced
  in the store by `requireSession()`: Next sets cookies only in server actions, route handlers and `proxy.ts`, so a
  read cannot extend or delete one. A cookie of an ended session stays until the next login or logout overwrites or
  deletes it; `proxy.ts` never re-sets it.
- **Logout:** delete the session, then `POST /api/v1/auth/revoke` with `{refresh_token}` and, as bearer, a
  `client_credentials` token of the client that opened the session (the API ends only sessions of the calling client
  and answers `204` either way); a failed revoke still logs out and is logged.
- **Throttle:** per client key (`clientIdFromHeaders`; trustworthy only behind Cloudflare's authenticated origin
  pulls, G1), 5 attempts a minute and 20 an hour, counted at the start. `forgive()` removes the attempt only when the
  password was never checked: the API unreachable, an answer off the contract, `invalid_client`,
  `unauthorized_client`.
- **CSRF:** `SameSite=Lax` plus Next's origin check on server actions; no GET changes state.
- **`proxy.ts`:** sets the CSP on every response; redirects to `/login` without a session cookie, except `/login`,
  `/health`, `/robots.txt`, `_next/static`, `_next/image` and the icons; on prefetch requests it skips the redirect,
  not the CSP.
- **CSP:** `default-src 'self'; script-src 'self' 'nonce-{n}' 'strict-dynamic'; style-src 'self' 'nonce-{n}';
style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none';
base-uri 'none'; form-action 'self'; frame-ancestors 'none'`; plus `X-Frame-Options: DENY`,
  `X-Robots-Tag: noindex, nofollow` and the shared headers.
- **Env** (`lib/env.ts`): `KNOTUM_API_CLIENT_SECRET` is the switch. Absent or empty means "not configured" on
  `/login`, whatever `KNOTUM_API_URL` and `KNOTUM_API_CLIENT_ID` hold. With a secret, the URL (https outside
  localhost) and the client id must be valid, or the server stops at start. `turbo.json` passes all three through.

### API client

- **Generation:** `openapi-typescript` (dev dependency) writes `src/schema.ts`. The slice first proves it runs under
  the workspace's TypeScript 7; if not, it isolates the generator's own TypeScript and gives the reason in the PR.
- **Runtime:** `createKnotumApiClient` over the generated `paths` (Q6: `openapi-fetch`, or a typed wrapper of the
  same shape): `baseUrl` required, injected `fetch`, `redirect: "error"`, `cache: "no-store"`, an `x-request-id` per
  call, after the booking's `cal-client.ts` (abort timeout, typed causes). The token endpoint is form-encoded and its
  errors use the API's envelope, not RFC 6749.
- **Timeouts** in one table per operation: 10 s for reads and lesson writes; 120 s for preview, create, top-up preview
  and create, reconcile, refresh, discard, mark-cancelled and calendar import, which call sevDesk or Graph (the API's
  transport waits up to 30 s per call). A timeout on create shows "being checked" and re-reads.
- **Sync:** `pnpm --filter @knotum/api-client sync <tag>` fetches `openapi.json` at that release tag of the public
  API repository, writes `source.json` (`tag`, `sha256`) and regenerates. A branch or SHA is refused.
- **Drift fails a check:** a freshness test regenerates in memory and compares with `src/schema.ts`;
  `apps/admin` has `"typecheck": "next typegen && tsc --noEmit"`, so `turbo run typecheck` fails on a removed or
  renamed operation or field; a weekly CI job syncs the API's latest release into its own checkout and runs that
  typecheck, so a breaking API release turns red before anyone clicks.

### A2 Abrechnen

| Region                      | Data (from the API)                                                                                                                                                                                                        | Actions                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Header                      | ready blocks, their sum, deferred blocks (A-B1's summary)                                                                                                                                                                  | "Termin eintragen" (A4)                                                                                                 |
| Noch nicht bestätigt        | count; ended lessons nobody confirmed: day, time, full name, subject, minutes                                                                                                                                              | duration chips; "Gehalten" (`held` with the minutes); "Ausgefallen" (`not_held`); "Absage < 24 h" (B4)                  |
| Bereit: one block per payer | payer, contact person and students, marks (BuT, prepaid, no sevDesk contact); rows: day, time, full name, subject, minutes ("geplant N Min." when they differ), a chip for a billable late cancellation, amount; block sum | row opens the popover; row checkbox (AD-15); "Zurückstellen" with until-date; "Rechnung erstellen · sum" (check, AD-14) |
| Zurückgestellt              | payer, lesson count, sum, until-date                                                                                                                                                                                       | "Jetzt abrechnen" ends the deferral                                                                                     |
| Vorkasse bald aufgebraucht  | family, hours left of the open top-up's hours, the day the credit lasts until, the top-up size (A-B16)                                                                                                                     | "Neue Vorkasse-Rechnung" (top-up check, then create)                                                                    |
| Aside                       | ready sum and count; open invoices: count, outstanding sum, the most urgent in the API's order (I1)                                                                                                                        | "Alle erstellen" (one check for every ready block, L8); "Alle Rechnungen" (A3)                                          |

- The marks come from the API's route, `sevdesk_contact_linked` and blockers, never from site rules. A payer routed
  `manual` (BuT) or `prepaid` gets the actions of Q12 (L11), not "Rechnung erstellen".
- **The check:** positions with their texts and amounts, the total, every blocker (create disabled) and every
  warning; `payer_changed` asks per lesson to keep the frozen payer or resolve it anew. Outcomes after confirming:
  `created` (draft or sent, per AD-04, with a link to A3), `failed`, `unknown` ("being checked", reconcile in A3),
  `preview_outdated` (the check reloads), `lesson_charged`, `invoice_blocked`, `sevdesk_unavailable`,
  `sevdesk_refused`; each in its own words.
- **Popover "Termin bearbeiten":** subtitle full name and planned time; Datum, Beginn, Dauer, Ende (derived), own
  rate (empty: the student's rate or the default), Betrag (read-only, the API's), Notiz; "Speichern" sends one
  `PATCH` with the changed fields only; a charged lesson opens read-only; "Absage eintragen" opens B4.
- **Regions:** an empty region is not rendered, except "Bereit", which says that nothing is ready. Each region is a
  `<Suspense>` inside a `catchError` boundary (`next/error`) whose fallback offers `retry()` as "Erneut laden".
- The last sync time sits in the navigation footer (S6), once the API reports it (A-B14).

### A4 and B4

- **A4 "Termin eintragen":** Schüler (students by full name), "Rechnung an" (read-only, from
  `GET /billing/students/{id}/payer`; `ambiguous` is a mark, no payer means the student pays), Fach (the subjects the
  API bills, A-B7), Datum, Beginn, Dauer, own rate (optional), Notiz, "Als gehalten abhaken" (on by default; a
  refusal by the API is shown). "Eintragen" creates the lesson and ticks it; `lesson_already_exists` says so; a tick
  that fails after the create shows "eingetragen, nicht abgehakt" with a retry.
- **B4 "Absage eintragen":** student, subject, day and time; kind ("Familie sagt ab", "Ich sage ab", "Nicht
  erschienen"); "Abgesagt am" (date and time; defaults to now only for a lesson that has not started, otherwise
  required); "Über" (WhatsApp, Telefon, E-Mail, optional); the banner with the time before the lesson and, per Q10,
  the API's suggestion; "Abrechnung" ("Berechnen" with the API's amount, or "Kulanz") shown and preselected after the
  API's cancellation preview (A-B4), reloaded when kind or "Abgesagt am" change - the maintainer decides. No reason
  is asked (Q11). "Absage speichern" records `cancellation_kind`, `cancelled_at`, `cancellation_channel` and the
  billing decision in one API call; once A-B15 ships the API sets "Abgesagt" in Outlook. Hidden in goal 1:
  "Ersatztermin anbieten" (goal 2) and "Betrifft" (goal 3).

### A3 Rechnungen

- **Header:** open count, outstanding sum, overdue count - all from the API.
- **Filters:** tabs as `NavLink` tabs (`?status=`), each with the API's count: "Alle", "Entwürfe" (while any exist),
  "Offen" (open, overdue, part paid), "Überfällig", "Bezahlt", "Storniert". Discarded drafts show only under "Alle"
  (chip "Verworfen"). Search `?q=` (number, recipient, student). A new filter or search goes to page 1.
- **Table:** fixed column widths, ellipsis on the recipient: Status, Nummer, Datum, Empfänger (+ "Vorkasse"), Termine,
  Fällig, Betrag; newest first; 50 per page with the pager at the bottom (`?seite=`). The number is a link to
  `?rechnung=<id>`, which opens the detail in the aside (below 1024 px it follows the list); the selected row carries
  `aria-current="true"`.
- **Detail:** number (none for a draft), date, recipient and contact line, state chip (a dunning level replaces its
  text), amount and due label, part payment, a drift mark naming the difference, for a top-up its usage (A-B12, a
  `Meter`), positions, the history the API reports; for `unknown` the candidates reconcile reported.
- **Actions per state:**

| State                    | Actions                                                                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| draft                    | "Aktualisieren" (`refresh`); "In sevDesk öffnen"; "Entwurf verworfen" records `discard` once the draft is deleted in sevDesk                              |
| open, overdue, part paid | "Aktualisieren" (`refresh`); "PDF" (A-B12); "In sevDesk öffnen"; "Storno eintragen" records `mark-cancelled` once the cancellation exists in sevDesk; Q13 |
| top-up, amount changed   | "Betrag übernehmen" (`accept-sevdesk-amount`)                                                                                                             |
| paid, cancelled          | "PDF"; "In sevDesk öffnen"                                                                                                                                |
| pending, unknown         | "Abgleichen" (`reconcile`)                                                                                                                                |
| failed, discarded        | none (final; a failed invoice's lessons are open again in A2)                                                                                             |

"Aktualisieren" stays until A-B14's schedule ships. A recording the API refuses (`invoice_state`) says so and
changes nothing; on a pending row younger than the API's grace it says "still being created".

Status tones (U1, on `Tag`): `positive` (paid; B4 "kostenlos"), `caution` (part paid; A2 "Absage < 24 h"; B4 "unter
24 h"), `critical` (overdue, a dunning level), `info` (prepaid), `outline` (open), `neutral` (draft), `struck`
(cancelled).

### Error codes

`content/` holds a message for each code a screen meets: the popover and A4 (`lesson_already_exists`,
`rate_not_quarter_hour`, `lesson_not_billable`, `lesson_charged`); L10 (`calendar_event_not_assignable`,
`calendar_event_already_assigned`, `calendar_alias_already_exists`); the check and A3 (`preview_outdated`,
`payer_changed`, `invoice_blocked`, `mixed_payers`, `invoice_state`, `sevdesk_unavailable`, `sevdesk_refused`); the
login (`invalid_grant` and `invalid_scope` share the neutral message; `invalid_request` and `validation_error` show it
too). A code without a message shows the generic error and is logged.

## Requirements

### Phase S - Platform

**S1 - Server kit.** _(now)_

- _Technique:_ AD-10: `createLogger`, `loggable`, `compact` (`apps/marketing/src/lib/log.ts`), `clientIdFromHeaders`
  (`modules/booking/server/client-id.ts`), `createSweeper` and `SWEEP_INTERVAL_MS`
  (`modules/booking/server/sweeper.ts`) and `createRateLimiter` with `RateLimitResult`
  (`modules/booking/server/rate-limit.ts`) move into `packages/server`, each with its generic tests; the booking's
  limiter, `ANTI_SPAM`, `maskEmail` and their tests stay and import from `@knotum/server`. `packageBoundaries` for the
  package; its Vitest project and the `AGENTS.md` glob; `AGENTS.md` "Where to look" names `@knotum/server`. As the
  arc's first slice it replaces the stale "Portal" row of `docs/testing.md` with the admin's rows
  ([_Test contract_](#test-contract)), adds `packages/server` and `packages/api-client` to the areas, and names
  `apps/admin/src` (logic, component) and `apps/admin/e2e` against the stub (page) in the layers table.
- _Check:_ none visible.
- _Tests:_ the moved tests; none new.
- _Acceptance criteria:_
  - [ ] Generic tests move, booking tests stay; no test logic changes; `just verify` green.
  - [ ] `packages/server` imports nothing from an app (`packageBoundaries`).

**S2a - Shared headers.** _(now; `refactor:`)_

- _Technique:_ `securityHeaders` from `apps/marketing/next.config.ts` into `packages/config/next/`; the env-access
  ESLint rule from `apps/marketing/eslint.config.mjs` into `packages/config/eslint/` as `envAccess()`; marketing uses
  both.
- _Check:_ none visible.
- _Tests:_ none (configuration).
- _Acceptance criteria:_
  - [ ] Marketing's response headers from a production build, before and after, in the PR: byte-identical.

**S2b - App scaffold.** _(after S2a)_

- _Technique:_ `apps/admin` on the shared presets with `envAccess()`, `lib/env.ts` ([_Session_](#session), Env),
  `instrumentation.ts`, `/health`, `robots.ts`, `public/`, `error.tsx`, `global-error.tsx` and `not-found.tsx`
  (fonts before `globals.css`), the root layout without `ThemeProvider` and with `await connection()`, `proxy.ts` with
  the CSP; the `typecheck` script; ports in `package.json` and `playwright.config.ts`, whose `webServer.env` sets the
  three `KNOTUM_API_*` to the stub; `AGENTS.md` names `apps/admin` in "Where to look" and in the env and `content/`
  conventions.
- _Check:_ `http://localhost:3001` shows the placeholder page; `/health`; the response headers.
- _Tests:_ headers (page layer, smoke).
- _Acceptance criteria:_
  - [ ] The `next build` route list shows no static page apart from `robots.txt` and the icons.
  - [ ] The smoke logs no CSP violation on the placeholder page and on a page with a dialog.
  - [ ] `process.env` in `apps/admin/src` outside `lib/env.ts`, `instrumentation.ts` and tests fails `just lint`.

**S3 - CI and image.** _(after S2b)_

- _Technique:_ `ci.yml`: an `admin` area (`apps/admin/**` without Markdown) with scoped lint, test, build and smoke
  steps; a `ui` change runs the admin's build and smoke too; the `docker` filter adds `apps/admin/**`; the Playwright
  version resolved without naming marketing; `docker-build` as a matrix over `APP`. `build.yml` takes an `app` input.
  The recipes that name marketing (`check-repeat`, `docker-build`, `docker-run`) take the app.
- _Check:_ none visible.
- _Tests:_ none (configuration).
- _Acceptance criteria:_
  - [ ] A PR touching only `apps/admin` runs the admin steps, not the full suite.
  - [ ] `docker build --build-arg APP=admin .` builds, and `/health` answers in the container.
  - [ ] The website's image and deploy are unchanged; nothing deploys.

**S4 - API client.** _(now: generator, sync and freshness test; `createKnotumApiClient` after Q6)_

- _Technique:_ `packages/api-client` as in [_API client_](#api-client), the contract from the latest API release
  (0.6.0: auth, enough for S5); `service-token.ts`; `stub/` with the synthetic fixture module; `packageBoundaries`,
  its Vitest project and the `AGENTS.md` glob; the weekly drift job (`.github/workflows/contract.yml`, also on changes
  to `packages/api-client/**`) runs `sync <latest tag>` and `pnpm turbo run typecheck`.
- _Check:_ none visible.
- _Tests:_ contract.
- _Acceptance criteria:_
  - [ ] Changing one description in `contract/openapi.json` fails the freshness test (mutation probe in the PR).
  - [ ] A wrong path, method or body fails the typecheck (`@ts-expect-error` type tests).
  - [ ] `sync` refuses a branch name; `source.json` names the tag and the file's SHA-256.
  - [ ] The runtime library follows Q6's answer.

**S5 - Login and session.** _(after S2b and S4; Q2 and Q7 answered)_

- _Technique:_ `modules/auth` after [_Session_](#session): `server/session-store.ts`, `server/session.ts`
  (`requireSession`, `apiFor(session)`), `server/actions.ts` (`login`, `logout`), `server/throttle.ts` (with
  `forgive()` added to `createRateLimiter` in `@knotum/server`), `server/log.ts`; the redirect in `proxy.ts`;
  `app/login/page.tsx`. May land as S5a (store, login, logout) and S5b (refresh, lifetime, throttle).
- _Check:_ `/login` against the stub: wrong password, locked account, not configured, an account without the admin
  role, success, logout, the session gone after a restart.
- _Tests:_ session, tokens, login gate, throttle, logs.
- _Acceptance criteria:_
  - [ ] Every answer of the token and `/auth/me` contract maps to one outcome (logic, table).
  - [ ] No cookie and a forged cookie both land on `/login`; after a login no token appears in any HTML, RSC payload
        or static asset (page layer, stub).
  - [ ] The stub sees the revoke from the client that logged in.
  - [ ] Mutation probes: dropping the role check, the lifetime check, the session check in a server action or the
        `forgive()` condition each fails a test.

**S6 - App shell.** _(after S5 and U3)_

- _Technique:_ `components/layout/navigation.ts` (seven entries with icon, label, route and goal; only shipped goals
  render), `AppShell` with `SideNav`, the brand block (`@knotum/ui/shell/logo` and a label), the last sync time once
  A-B14 ships, logout in the navigation footer; `/` redirects.
- _Check:_ `/abrechnen` and `/rechnungen` (placeholders): navigation, current page, logout; at 1180 px and 1440 px.
- _Tests:_ none beyond U3's.
- _Acceptance criteria:_
  - [ ] Entries of later goals are not in the DOM.

### Phase U - Components in `@knotum/ui`

Parallel to phase S, in the order U1, U2, U3, U4: each adds exports to `packages/ui/package.json` (E-17).

**U1 - Status tones.** _(now)_

- _Technique:_ the status colours of the mockups README as tokens (raw, semantic roles, `@theme`); `Tag` gains the
  tones `positive`, `caution`, `critical`, `info`, `neutral` beside its `outline`, and a `struck` variant
  ([_A3_](#a3-rechnungen)); colour tokens need no `cn` entry (`cn.ts`). Story.
- _Check:_ Storybook, the tag story with every tone.
- _Tests:_ none (token values and variants are configuration).
- _Acceptance criteria:_
  - [ ] No hex value outside `tokens.css`; `just ratchet` does not rise; no second pill component.

**U2 - Checkbox and segmented chips.** _(after U1)_

- _Technique:_ `forms/checkbox` (a native input with its label); `ChoiceChips` gains `variant: "segmented"` for the
  duration and kind controls. Stories.
- _Check:_ Storybook: both stories, keyboard and pointer.
- _Tests:_ none new (the checkbox is native; the existing choice widget tests cover the segmented variant).
- _Acceptance criteria:_
  - [ ] Existing `ChoiceChips` stories and widget tests pass unchanged.

**U3 - App shell, side navigation and tabs.** _(after U2)_

- _Technique:_ `shell/app-shell` (navigation column, main, optional aside; stacked below 1024 px), `shell/side-nav`
  (brand slot, items, footer slot); `NavLink` gains `variant: "side"` (icon, label, badge slot) and `variant: "tab"`
  (label plus count; the current tab `aria-current="page"`). Stories.
- _Check:_ Storybook at 1440 px, 1180 px and 800 px.
- _Tests:_ component: the current side item and the current tab carry `aria-current="page"`.
- _Acceptance criteria:_
  - [ ] The navigation is one landmark with a name; the current page is marked.

**U4 - Table, pager, meter and search.** _(after U3)_

- _Technique:_ `data/table` (a semantic table with fixed layout, column widths as props, a truncating cell, a current
  row), `data/pager` (previous, next, page links with gaps, the range text), `data/meter` (a native `<meter>` with
  label and value text), and a leading icon slot on `forms/field`'s `Input` for `type="search"`. Stories.
- _Check:_ Storybook: a long recipient truncates; the pager at page 1, a middle page and the last page; the meter.
- _Tests:_ component: the pager's links and gaps.
- _Acceptance criteria:_
  - [ ] Columns keep their widths with any content.

### Phase L - A2 and the lesson dialogs

Every slice here waits for Q1: an API release carrying `billing.md`'s SF2-2, SF3-1 and SF4-3.

**L1 - Not confirmed.** _(after S6, U2 and the API release of Q1)_

- _Technique:_ `modules/lessons`: ended lessons in `planned` (`GET /billing/lessons?status=planned&to=<today>`, ended
  ones filtered on the server until A-B2); imported cancellations join once A-B3 ships; names from `GET /crm/parties`
  until A-B18; "Gehalten" and "Ausgefallen" as server actions.
- _Check:_ `/abrechnen` against the stub: rows, "Gehalten" with 45 minutes, "Ausgefallen", an API error.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [ ] "Gehalten" sends one `PATCH` with `status` and `minutes` only; the row leaves only after the API confirmed.

**L2 - Edit a lesson.** _(after L4)_

- _Technique:_ the popover of [_A2_](#a2-abrechnen) in `modules/lessons/components/`, opened from a ready row; one
  `PATCH` with the changed fields; `lesson_charged` read-only.
- _Check:_ a ready row in A2: change start, duration and rate; cancel; Escape; a charged lesson.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [ ] An unchanged field is not sent; "Betrag" shows the API's value after saving (or its quote, A-B5).

**L3 - Add a lesson (A4).** _(after S6, U2, the API release of Q1 and A-B7)_

- _Technique:_ `POST /billing/lessons`, then `PATCH` to `held` until A-B6 creates and ticks in one call; students from
  the CRM, the payer from `GET /billing/students/{id}/payer`, subjects per A-B7; "Betrag" hidden until A-B5.
- _Check:_ "Termin eintragen" in A2: a past lesson ticked, a future one, a duplicate start, a failing tick.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [ ] A failing tick after a successful create shows the half state and its retry, never success.

**L4 - Payer blocks.** _(after S6, U1 and the API's open-lessons read, SF5-3 with A-B1)_

- _Technique:_ `modules/billing`: blocks, rows (full names), marks, sums, the header and the aside's ready part;
  read-only apart from the popover (L2).
- _Check:_ `/abrechnen` against the stub: a family with two children, a self-paying student, a BuT payer, a prepaid
  payer, a payer without a sevDesk contact.
- _Tests:_ money display.
- _Acceptance criteria:_
  - [ ] The fixture's block sum differs from the sum of its rows on purpose, and the screen shows the fixture's sum.

**L5 - Check and create.** _(after L4, U2 and the API's preview and create, SF5-4 and SF6-1; Q8 answered)_

- _Technique:_ the check of AD-14 as a dialog in `modules/billing/components/`; the row checkboxes (AD-15);
  `server/actions.ts` sends the ticked lesson ids with the fingerprint; every outcome in [_A2_](#a2-abrechnen).
- _Check:_ against the stub: a clean draft, a blocker, `payer_changed`, `preview_outdated`, `unknown`, a double
  click, a partial selection.
- _Tests:_ create invoice, money display.
- _Acceptance criteria:_
  - [ ] Mutation probes: dropping a lesson id, the fingerprint or the double-click guard each fails a test.
  - [ ] `preview_outdated` reloads the check and sends no create.

**L6 - Record a cancellation (B4).** _(after L1, U2 and the API's A-B4; Q9, Q10 and Q11 answered; A-B15 for the
Outlook category, without it the dialog records only)_

- _Technique:_ the dialog of [_A4 and B4_](#a4-and-b4) in `modules/lessons/components/`; the preview call on every
  change of kind or time; one server action to record.
- _Check:_ B4 from A2: a family cancelling 21 hours before ("Berechnen" and "Kulanz"), "Ich sage ab", "Nicht
  erschienen"; per Q9 an upcoming lesson five days ahead.
- _Tests:_ cancellation.
- _Acceptance criteria:_
  - [ ] The preselection follows the API's preview; the decision sent is the one on screen (mutation probe).

**L7 - Defer a block.** _(after L4 and the API's deferral, A-B8)_

- _Technique:_ the "Zurückstellen" popover (next lesson, end of week, end of month, a date), "Jetzt abrechnen".
- _Check:_ defer each way, then "Jetzt abrechnen"; a reload on another device keeps the deferral.
- _Tests:_ lesson writes (the deferral row).
- _Acceptance criteria:_
  - [ ] The until-date is the API's, not the browser's.

**L8 - Create all.** _(after L5)_

- _Technique:_ one check listing every ready block with its own preview, then one create per block in order, the
  outcome per block; the button's label after AD-04.
- _Check:_ against the stub: three ready blocks, one with a blocker.
- _Tests:_ create invoice.
- _Acceptance criteria:_
  - [ ] A blocked block is skipped and named; the others are created once each.

**L9 - Low credit and top-up.** _(after L5 and the API's credit accounts, SFP-1a to SFP-2b with A-B16)_

- _Technique:_ the "Vorkasse bald aufgebraucht" card; the top-up through the same check as L5.
- _Check:_ against the stub: one family under the hint, a top-up draft.
- _Tests:_ money display, create invoice.
- _Acceptance criteria:_
  - [ ] Hours left, hours total, the date and the top-up size are the API's values.

**L10 - Unassigned calendar events.** _(after S6 and the API release of Q1; only if Q14 is answered yes)_

- _Technique:_ a region above "Noch nicht bestätigt" from `GET /billing/calendar/events` (or its successor under the
  API's planned `/api/v1/scheduling`): assign (student, subject, minutes, optional alias) or dismiss.
- _Check:_ against the stub: an unmatched name, a changed and a vanished occurrence.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [ ] An assigned event shows up as a not-confirmed lesson after the API's answer.

**L11 - Manual and prepaid blocks.** _(after L4; Q12 answered; the API's SFP-1b, and A-B9 for BuT)_

- _Technique:_ per Q12: "Manuell abgerechnet" on a BuT block records the hand-written invoice (A-B9); "Mit Vorkasse
  verrechnen" on a prepaid block calls `POST /billing/prepaid-accounts/{id}/settle`.
- _Check:_ against the stub: a BuT block, a prepaid block with enough and with too little credit.
- _Tests:_ create invoice (the recorded or settled lessons are exactly the shown ones).
- _Acceptance criteria:_
  - [ ] After the API's answer the block leaves "Bereit"; nothing is computed on the site.

### Phase I - Invoices (A3)

**I1 - List.** _(after S6, U1, U3, U4 and the API's invoice list, SF6-1 with A-B11)_

- _Technique:_ `modules/invoices`: tabs, search, table, pager from search params; counts and the header from the
  API; the A2 aside's open-invoices box from the same read, sorted by urgency.
- _Check:_ `/rechnungen` against the stub: each tab, a search without hits, page 2 of 7, a long recipient; the box in
  A2.
- _Tests:_ money display.
- _Acceptance criteria:_
  - [ ] A filter or search change lands on page 1; 50 rows per page.

**I2 - Detail.** _(after I1 and A-B12; the PDF and the top-up usage after their answers)_

- _Technique:_ the aside: header, amount box, part payment, drift, top-up usage (`Meter`), positions, history, the
  candidates of `unknown`, "PDF" (`rechnung.pdf/route.ts`, through `SmartLink`) and "In sevDesk öffnen".
- _Check:_ a draft, an open, an overdue with a dunning level, a part-paid, a prepaid, a cancelled and an `unknown`
  invoice.
- _Tests:_ money display.
- _Acceptance criteria:_
  - [ ] A draft shows no number; the PDF route checks the session itself.

**I3 - Recordings.** _(after I2 and the API's SF6-2)_

- _Technique:_ "Aktualisieren", "Entwurf verworfen", "Storno eintragen", "Abgleichen" (pending and unknown only) and
  "Betrag übernehmen" as server actions; a confirmation before each recording.
- _Check:_ each recording against the stub, also the refusal `invoice_state` and a young pending row.
- _Tests:_ recordings.
- _Acceptance criteria:_
  - [ ] A refused recording changes nothing on screen.

**I4 - Sending actions.** _(after I3; only after Q13 and the API's A-B10)_

- _Technique:_ "Erneut senden" and "Zahlungserinnerung" per Q13's answer.
- _Check:_ against the stub, an overdue invoice: reminder; an open one: resend.
- _Tests:_ recordings.
- _Acceptance criteria:_
  - [ ] Each action sends one API call and shows the API's answer.

### Phase G - Go-live

**G1 - Hosting.** _(after S3, S5 and S6; Q1 to Q5 answered; the API's A-U3 and A-U5 released)_

- _Technique:_ `release.yml` gains an `image-admin` job calling `build.yml` with `app: admin` (image per Q5), and the
  deploy waits for both; the admin's service in `compose.yml` carries `# x-release-please-version` (the file is in
  `extra-files` already). `.env.example` for the admin. Settings for the maintainer, listed in the PR:
  `just bootstrap-client knotum-admin --application "auth:users:login" --delegated "account:self crm:read billing:read
billing:write"` at the API, then a secret with `expires_at` (`POST /auth/clients/knotum-admin/secrets`); the admin
  account's login address (Q3); the host and its Dokploy application; Cloudflare with authenticated origin pulls; the
  env variables. No agent deploys.
- _Check:_ the maintainer, on the host: login, logout, `/health`, headers; a request that bypasses Cloudflare is
  refused.
- _Tests:_ none.
- _Acceptance criteria:_
  - [ ] The PR lists every setting; nothing in it needs a secret in the repository.

**G2 - Parallel month.** _(after G1, L1, L2, L3, L5, L6, L7, L8, L9, L11, I3, L10 if Q14 is yes, and the API's A-B3
and A-B14)_

- _Technique:_ none: the maintainer runs a month in parallel to the time tracker; each difference is a `fix:` PR with
  its regression test. Afterwards the time tracker is switched off and the API's switch of AD-04 turned.
- _Check:_ the month's invoices in sevDesk against today's.
- _Tests:_ one regression test per difference.
- _Acceptance criteria:_
  - [ ] The maintainer records the month as done; this spec's status becomes Implemented.

## Test contract

The admin's rows in `docs/testing.md` (S1 adds them). The money and session rows get mutation probes.

| Contract       | What a user relies on, or what costs money, rights or data when wrong                                                                                                          | Layer                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Session        | No page, route handler or action answers without a valid session; a forged or expired cookie lands on `/login`; logout ends the session and revokes it with the login's client | page (forged cookie, logout); logic (store, lifetime, refresh)            |
| Tokens         | No token or secret reaches the browser                                                                                                                                         | page: scan of HTML, RSC payloads and static assets                        |
| Login gate     | Only role `admin` with the billing scopes gets a session; a login of another role looks like a wrong password and is revoked                                                   | logic                                                                     |
| Throttle       | Per client key, counted at the start, forgiven only when the password was never checked                                                                                        | logic                                                                     |
| Contract       | The generated schema matches the vendored contract; a wrong path, method or body fails the typecheck                                                                           | logic, typecheck                                                          |
| Money display  | Every amount, sum and count is the API's value, formatted; nothing is added up                                                                                                 | component (the fixture's sums differ from their rows); logic (formatters) |
| Create invoice | Exactly the ticked lessons with the preview's fingerprint; an outdated preview never creates; one create per click; every outcome visible                                      | logic (action), component (check)                                         |
| Lesson writes  | Each action sends one operation with only the changed fields; a refusal is shown and nothing claims success                                                                    | logic, component                                                          |
| Cancellation   | Kind, time, channel and the billing decision reach the API as chosen; the suggestion is the API's                                                                              | logic                                                                     |
| Recordings     | Refresh, discard, cancellation, reconcile and settle send one call each and show the API's answer                                                                              | logic                                                                     |
| Headers        | Every admin response is `noindex`, not frameable and carries the CSP                                                                                                           | page (smoke)                                                              |
| Logs           | One line per login attempt and write, ids only                                                                                                                                 | logic                                                                     |

## Timeline / phasing

```text
S1;  S2a -> S2b -> S3;  S4 (generator now, runtime after Q6);  U1 -> U2 -> U3 -> U4
S2b + S4 + Q2 + Q7 -> S5;  S5 + U3 -> S6
API release (Q1) + S6 + U2 -> L1;  API release + S6 + U2 + A-B7 -> L3;  API release + S6 + Q14 -> L10
S6 + U1 + API SF5-3 (A-B1) -> L4 -> L2;  L4 + U2 + API SF5-4, SF6-1 + Q8 -> L5 -> L8;  L5 + API SFP (A-B16) -> L9
L1 + U2 + API A-B4 + Q9-Q11 -> L6;  L4 + API A-B8 -> L7;  L4 + Q12 (+ A-B9) -> L11
S6 + U1 + U3 + U4 + API SF6-1 (A-B11) -> I1 -> I2 (A-B12) -> I3 (API SF6-2) -> I4 (Q13, A-B10)
S3 + S5 + S6 + Q1-Q5 + API A-U3, A-U5 -> G1;  G1 + all flows + API A-B3, A-B14 -> G2
```

Shared files: `AGENTS.md` (S1, S2a, S2b, S4), the Vitest projects and `turbo.json` (S1, S4, S5), `ci.yml` and
`justfile` (S2b, S3), `packages/ui/package.json` (U1 to U4), `tokens.css` (U1), `primitives/link.tsx` (U3),
`packages/ui/src/forms/choice-chips` (U2), `content/` of the admin (every screen slice), `modules/lessons/components/`
(L1, L2, L3, L6), and `apps/marketing/src/modules/booking/**` (S1 here, F1 of
[`registration-form.md`](registration-form.md)). The API's slices named above come from `billing.md` and from its
planned amendment for the roadmap's deviations 1 to 5 and 9 (roadmap next step 3; in work in the knotum API's
session, stacked on api#256); a screen slice syncs the contract from the API release that ships its operation.

## Open questions

### For the maintainer

1. **An API release before the billing slices (L1, L3, L10, G1).** The latest knotum API release, 0.6.0, has no
   `/billing` route and no billing scopes; lessons, rates, payers and the calendar import are merged but unreleased,
   and `billing.md` builds each site module after the release that carries its API slices. Proposal: ship the pending
   API release before the admin's phase L. Reason: the admin vendors its contract only from a release tag.
2. **Session store (S5, G1).** Proposal: process memory, one replica; a deploy or restart logs the maintainer out, and
   the API sessions left behind expire on their own. Alternative: a file on a Dokploy volume, encrypted with a key
   from the environment, so a deploy keeps the session. Reason: no new service, no database in Next, tokens stay on
   the server; a login a day costs less than a store to run. Lifetime: 24 hours idle, at most the API's refresh
   lifetime.
3. **Second factor and lockout (G1).** The API locks a password login per account after 5 failures for up to 15
   minutes and accepts that anyone who knows the address can keep an account locked; the Impressum publishes the
   provider's e-mail. Proposal: the admin account logs in with an address published nowhere; goal 1 goes live with
   password, per-IP throttle and the API's lockout; the API adds TOTP for the admin role (its P2) before sending goes
   live (AD-04). Reason: the admin is public and shows every family's data and money.
4. **Host (G1).** Proposal: a subdomain next to the website's and the API's, behind Cloudflare with authenticated
   origin pulls like the others; the maintainer names it and sets up the Dokploy application. Reason: AD-07.
5. **Image and release (S3, G1).** Proposal: one release for both apps (one version, one tag, one changelog); a
   second image `ghcr.io/knotum/site-admin`; the deploy deploys both. Consequence: every admin release redeploys the
   website too. Alternative: a second release-please component for `apps/admin` with its own tag and changelog.
   Reason: one component stays simpler while one person ships both; it also settles `foundation-refactor.md`'s open
   2.0.0 item. Open: whether `knotum/workflows`' deploy can deploy two applications of one repository.
6. **Runtime dependency `openapi-fetch` (S4).** Proposal: yes (by the generator's authors, small, typed paths and
   bodies); otherwise a typed wrapper over `fetch` of about 100 lines with the same shape. Reason: a new runtime
   dependency is ask-first.
7. **Agents and the API secret (S5).** Proposal: the agent guard requires `KNOTUM_API_CLIENT_SECRET=` in front of the
   admin's `dev`, `build`, `smoke` and `check`, as it does `CAL_API_KEY=`; `turbo.json` passes the three
   `KNOTUM_API_*` through; e2e uses only the stub. Reason: AD-20; the guard is the maintainer's file.
8. **Leaving a lesson out of an invoice (L5, AD-15).** Proposal: a checkbox per row, all ticked by default; with a
   partial selection the button reads "Rechnung erstellen" without a sum and the check shows the preview's total.
   Reason: the roadmap's "picks the lessons and defers the rest" needs it and the mockup does not draw it; a sum of
   the ticked rows would be computed on the site.
9. **Where B4 opens in goal 1 (L6).** The B4 mockup records cancellations of upcoming lessons, but in goal 1 only A2
   lists lessons, all of them ended. Proposal: also an "Absage eintragen" button in A2's header that picks an upcoming
   lesson (`GET /billing/lessons?from=<today>&student_id=`). Alternative: ended lessons only until B1 (goal 2).
   Reason: a family cancels before the lesson; recording it afterwards loses the time the 24-hour rule needs.
10. **The 24-hour suggestion (L6).** The AGB make a cancellation later than 24 hours before the start, and a no-show,
    billable unless an important reason is shown. Proposal: the API applies this rule and returns `suggest_billable`
    with `hours_before`; B4 preselects it, the maintainer decides. Without it, B4 shows only `hours_before` and
    preselects nothing. Reason: AD-03; the knotum API's session asks this too.
11. **"Grund" in B4 (L6).** Proposal: no reason chips and no note field in B4; the lesson's note stays in the popover.
    Reason: "krank" is health data, usually about a minor. The AGB's exception for an important reason leads to
    "Kulanz", which the billing decision already records.
12. **BuT and prepaid blocks (L11).** `billing.md` decision V bills authorities by hand in v1, but the mockup shows a
    BuT block with "Rechnung erstellen" and a BuT invoice in A3. A prepaid lesson is charged at the tick; one that was
    not (the account was opened later) shows with route `prepaid` and has no action in the mockup. Proposal: keep
    decision V; "Manuell abgerechnet" records the hand-written invoice (A-B9), and "Mit Vorkasse verrechnen" charges a
    prepaid block (`POST /billing/prepaid-accounts/{id}/settle`, `billing.md` SFP-1b). Reason: an authority invoice
    through sevDesk is a `billing.md` change no roadmap deviation names.
13. **Resend, reminder and cancel from A3 (I4).** Proposal: until the API sends (AD-04), these stay in sevDesk: "In
    sevDesk öffnen", then record in the admin (`mark-cancelled`); resend and reminder come as API operations with the
    sending switch. Reason: `billing.md` decision B and its non-goal "Sending, cancelling, dunning"; only sending is
    decided so far.
14. **Unassigned calendar events in A2 (L10).** Proposal: yes, a region above "Noch nicht bestätigt"; and, if the
    parallel month should start before the API imports on a schedule (A-B14), a "Kalender abgleichen" action there
    (`POST /billing/calendar/import`, the last 14 Berlin days). Reason: an unmatched appointment is a lesson missing
    from billing; no mockup places unassigned or changed occurrences, B1 included, and B3 comes with goal 3.
15. **The payment page's spec.** `payment-page.md` P1 and P2 sit on the discarded stack (#299, #300). Proposal: mark it
    paused and rebuild P1 on `@knotum/api-client` after S4, with the scope `billing:payment:read` proposed in api#256
    (not on `main`). Reason: a spec on `main` still points at a client that will not exist.

### For the knotum API

Where the admin needs what the API's specs do not have yet. Each names the spec it would amend; the ids stay as sent
to the knotum API's session on 2026-12-09.

`billing.md`:

- **A-B1 Open lessons per payer (L4).** Proposal: `GET /billing/billable-lessons` items carry `payer_id`, `route`,
  `rate_cents_per_hour`, `rate_source`, `amount_cents`, `planned_minutes`, `status` and `cancellation_kind`, computed
  without sevDesk; a grouped read per payer with display name, contact person, students, lesson count, `total_cents`,
  `sevdesk_contact_linked`, `manual_billing`, `route`, the next lesson and the deferral; and a summary: ready block
  count, ready sum, deferred block count.
- **A-B2 Lesson list (L1, L2).** `GET /billing/lessons/{id}` is specified. Proposal: the list items add `payer_id`,
  `amount_cents` and `rate_source`; the list filters `ended`, `payer_id` and `billable`.
- **A-B3 "Not confirmed" (L1).** `cancelled` with `billable=false` means both "imported, nobody decided" and "decided:
  goodwill". Proposal: `confirmed_at` set by any decision of the maintainer; not confirmed = ended without it.
- **A-B4 Cancellation details (L6, deviation 4).** Taken up by the knotum API's session: `cancellation_kind`
  (`family`, `maintainer`, `no_show`), `cancelled_at`, `cancellation_channel` (`whatsapp`, `phone`, `email`) on the
  lesson, set in one call with status and `billable`; no reason stored. Proposal on top: a pure preview,
  `POST /billing/lessons/{id}/cancellation/preview {kind, cancelled_at}` answering `hours_before`, `amount_cents` and,
  per Q10, `suggest_billable`; it stores nothing.
- **A-B5 Amount of an unsaved change (L2, L3).** Proposal: a pure quote, `POST /billing/lessons/quote` with student,
  start, minutes and optional rate, answering amount, rate, rate source and payer.
- **A-B6 Create and tick at once (L3).** Proposal: an optional `status` on `LessonCreateRequest`.
- **A-B7 Subjects that can be billed (L3).** Proposal: `GET /billing/subjects`, the labels with a sevDesk part, so A4
  cannot create a lesson that later blocks with `subject_without_part`.
- **A-B8 Deferral (L7).** Proposal: `PUT`/`DELETE /billing/payers/{party_id}/deferral {until}`; it marks the block
  only. Reason: it must hold across the Mac and the iPad.
- **A-B9 BuT lessons (L11, Q12).** Route `manual` creates no charge, so these lessons stay open forever. Proposal:
  record a hand-written invoice (`POST /billing/manual-invoices` with lesson ids and the sevDesk number) as charges
  without a sevDesk write; A3 lists it.
- **A-B10 Sending (AD-04, deviation 2, I4).** Proposal: `POST /invoices/{id}/send` as an outbound write; a setting
  `draft|send` the admin can read (with A-B14's status); "create all" as one create per block; resend and reminder
  decided with it (A-B13 of the first list, merged here), as they amend decision B.
- **A-B11 Invoice list (I1, deviation 3).** Proposal: items add a display state (`draft`, `open`, `overdue`,
  `partly_paid`, `paid`, `cancelled`, `discarded`, plus `pending`, `unknown`, `failed`), due date, paid and open
  cents, dunning level, kind (`lessons`, `topup`), recipient display name, lesson count and drift; filters `state` and
  `q`; sort newest first or `urgency` (overdue and dunning first); a summary with the counts per tab as A3 defines
  them and the outstanding sum.
- **A-B12 Invoice detail (I2).** Proposal: frozen positions, history events from sevDesk reads (sent, payments,
  reminders, cancellation with the replacing number), the sevDesk invoice id for the link, the candidates of
  `unknown`, and for a top-up its usage (hours bought, hours left, the lessons charged against it). The PDF,
  `GET /invoices/{id}/pdf` as a read of sevDesk's rendered file, not stored, needs an exception to `billing.md`'s
  rule against pass-through routes; without it goal 1 offers only "In sevDesk öffnen". If decision S's one account
  per payer has no usage per top-up, say so: A3 would then show the account's statement, a mockup deviation for the
  maintainer.
- **A-B13** merged into A-B10.
- **A-B14 Sync time and schedules (S6, G2, deviation 5).** Proposal: `GET /billing/sync-status` with the last calendar
  import and the last invoice refresh. The scheduled refresh and import are in the knotum API's handoff as a question:
  a new ADR changing ADR 0010 point 4 ("no background sync") and ADR 0011's "no recurring schedules", and amending
  `billing.md`'s non-goal "A job queue, a background sync" and `calendar-categories.md`'s "Changing the billing
  import".
- **A-B16 Credit in hours (L9).** The hint flag and the top-up positions are on `main`; decision S counts money.
  Proposal: the account read adds `hours_left`, `hours_total` of the open top-up and `lasts_until` from the scheduled
  lessons, at the highest current rate of the account's children; the top-up preview accepts hours.
- **A-B17 Pointers.** `billing.md`'s header and non-goals still name the admin helper ("The screens ... are knotum
  Site's admin helper", "Hosting the admin screens ... on the maintainer's machine"). Proposal: point to this spec and
  drop the hosting non-goal (roadmap deviation 8).
- **A-B18 Names (L1, L4).** Billing reads carry ids only, and `GET /crm/parties` has no `ids` filter. Proposal: names
  in the billing reads, or an `ids` filter of up to 100 on `GET /crm/parties`.

`calendar-categories.md`:

- **A-B15 "Abgesagt" in Outlook (L6).** Setting it is a non-goal there. Proposal: a late cancellation and a no-show
  set it as a job after the record; say what an early cancellation does to the appointment.

`user-authentication.md`:

- **A-U1** needs no change: confidential clients with these grants and secrets with `expires_at` exist on `main`; G1
  sets them up.
- **A-U2 Session lifetime per client.** The refresh token lives 30 days, without idle end. Proposal: accept for goal 1
  (the admin ends idle sessions itself); a per-client lifetime later.
- **A-U3 Own sessions and password (P1-2, api#158).** Proposal: before go-live, so the admin never needs
  `auth:users:manage`.
- **A-U4 Second factor.** See Q3.
- **A-U5 `Cache-Control: no-store` on token responses (api#163).** Proposal: before go-live.
- **A-U6 The contract once the admin is live** (the API's `AGENTS.md` and `release-flow.md`). Proposal: from the
  admin's first production release, a renamed or removed operation or field needs `!` and a site PR in the same
  release window; optionally `openapi.json` as a release asset.
- **A-U7 Lockout of role accounts.** Proposal: revisit the accepted trade-off (anyone who knows the address can keep
  an account locked) for accounts with a stored role, now that the admin is public.

## Rules for implementing agents

- [`AGENTS.md`](../../AGENTS.md) applies in full. `Review: deep` (auth, money: every write that changes status,
  minutes, rate, deferral or charges): S4, S5, L1, L2, L3, L5, L6, L7, L8, L9, L10, L11, I3 and I4. `Review:
evidence`: S1, S2a, S2b, S3, S6, U1 to U4, L4, I1, I2, G1 and G2.
- Never run the admin against a real knotum API or sevDesk, and never put a real client secret into an env file a
  command of yours loads (AD-20); the stub or a local API with synthetic data only.
- Sync the contract only from an API release tag; a slice whose operation is not released waits.
- Before a screen slice, re-read its mockup: data, flows, columns, states and dialogs are binding (AD-06).
- A decision here changes only with the maintainer; an API answer that differs from a proposal above gets an
  **Amended** line before code follows it.

[billing]: https://github.com/knotum/api/blob/main/docs/specs/billing.md
[auth]: https://github.com/knotum/api/blob/main/docs/specs/user-authentication.md
[adr-0001]: https://github.com/knotum/api/blob/main/docs/decisions/0001-openapi-as-contract.md
