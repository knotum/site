# Spec: Admin app (goal 1: billing and invoices, hosted, login through the site's server)

> Status: Draft, 2026-12-09; amended 2026-12-10 with the knotum API's answers, all three rounds (its draft stack,
> knotum/api #326 to #329); the maintainer answered the open questions on 2026-12-12 ([_Decided by the
> maintainer_](#decided-by-the-maintainer)). Implementation started on 2026-12-15: one task per slice (#370 to #397,
> under #350); a slice's progress is its task and its ticked criteria. The portal uses the contract from
> [knotum API v1.0.0](https://github.com/knotum/api/releases/tag/v1.0.0) from S6 onwards. It includes the billing
> operations for goal 1 and both authentication prerequisites for G1 (A-U3 and A-U5). On 2026-12-28 the maintainer
> chose one release with independent deployments (Q5). G1 still needs the hosting checks below.
> Builds on the maintainer's [roadmap](../admin/roadmap.md) (goal 1, decisions of 2026-12-09) and the
> [mockups](../admin/mockups/README.md) A2, A3, A4 and B4; on the knotum API's [`billing.md`][billing], the BFF
> contract in [`user-authentication.md`][auth] and [ADR 0001][adr-0001]; on
> [`foundation-refactor.md`](foundation-refactor.md) for module rules, `@knotum/ui` and tokens. Of that spec's phase F
> it decides the portal app (`apps/portal`, whose first area the admin is), auth, session store, domain, OpenAPI
> sourcing, status colours, analytics, typography density and the API mock; the student area comes later into the same
> app (AD-07). The two ideas the roadmap brings back (a generated client, the login through the site's server) are
> decided anew here (AD-08, AD-09, Q2, Q6); no other decision of the discarded admin-helper spec (#269) applies. This
> spec is the decision record for the admin and for the portal app it starts.

## Problem statement

Billing runs outside knotum today: lessons are counted in a separate time tracker and invoices are written in
sevDesk by hand. The knotum API provides lessons, rates, payers, calendar import and invoice operations
from v1.0.0. Goal 1 replaces the time tracker. On this side
nothing exists for it:

- **No admin.** `main` holds only the website. The earlier portal stack (#269 to #300) ran only locally and had no
  design of its own; the roadmap discards it.
- **No API client and no login.** Nothing on `main` calls the knotum API or holds a person's session.
- **No admin components.** `@knotum/ui` has no table, app shell, checkbox, pager, meter or status tones, and its
  type scale is set for the website.
- **The mockups leave gaps a build cannot guess:** no check before "Rechnung erstellen", no opener for A4 and B4, no
  way to leave a lesson out of an invoice, no draft state in A3, and a "Betrag" field where the API takes a rate.
  _Decisions_ closes them.

## Goals

1. A hosted admin, the first area of the portal app (AD-07), public behind the maintainer's login, usable on a
   desktop and on an iPad in landscape.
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
- The student area of the portal (later, in the same app and with the same login, AD-07) and a family login.
- Money logic in the site: no rate resolution, no sums, no 24-hour rule, no hours derived from a balance.
- Writing to sevDesk or the calendar from the site; both stay the API's.
- Creating and editing students, payers, rates and sevDesk contacts (goals 4 and 5), and creating, renaming or deleting
  subjects (L12 links them only).
- A dark theme and analytics.

## Decisions

| #     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Date                                                               |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| AD-01 | The admin is hosted and public, behind the maintainer's login; no VPN.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-12-09, maintainer (roadmap)                                   |
| AD-02 | The portal stack is discarded and the admin built anew from the mockups.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-12-09, maintainer (roadmap)                                   |
| AD-03 | The site computes nothing: amounts, sums, counts, balances, hours left, the date a credit lasts until and the cancellation suggestion come from the API, and what it does not send is not shown. Formatting cents, minutes and Berlin dates is display, not computing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-12-09, maintainer (roadmap)                                   |
| AD-04 | During the trial phase "create invoice" creates drafts; afterwards the API finalises and sends. The switch is the API's (`BILLING__SEND_INVOICES`): a create always makes a draft, and with `sending_enabled` (`GET /billing/invoices/summary`) a second call sends it; the admin labels its buttons after that flag. **Amended 2026-12-10** (`billing.md` decision B as amended, A-B10). Turning sending on waits for TOTP on the admin login (Q3, the API's M25).                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 2026-12-09, maintainer (roadmap); 2026-12-12, maintainer (Q3)      |
| AD-05 | Combining is free: per payer the maintainer bills the lessons picked and defers the rest; no setting. The ticks pick the lessons, and deferral works per block (AD-15).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | 2026-12-09, maintainer (roadmap); 2026-12-12, maintainer (Q8)      |
| AD-06 | Binding in the mockups: data, flows, columns, states and dialogs; wording, rounding and pixel values are refined in code on `@knotum/ui`. Where sample data breaks a fixed rule of the mockups README, the rule wins: A2's rows show full names.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | 2026-12-09, maintainer (mockups README)                            |
| AD-07 | A separate Next.js app `apps/portal` (`@knotum/portal`) on `lernen.leonweimann.de`, not a route of `apps/marketing`, with its own image (`ghcr.io/knotum/site-portal`), container and host behind Cloudflare with authenticated origin pulls, so a portal failure or restart never takes the website down; its own cookie scope, CSP and `noindex`, no Umami. The admin is its first area; the student portal comes later into the same app with the same login, by the account's API roles, so what `/` shows depends on the account. Rejected: the website's host (a shared origin with the website's Umami and Cal.com embed, path routing in the proxy, a per-path CSP). Both apps share one release and deploy independently (Q5).                                                                                                                                                                                             | 2026-12-09, this spec; 2026-12-12, maintainer (Q4, Q5)             |
| AD-08 | Backend-for-frontend after the API's BFF contract ([_Session_](#session)): an opaque session id in a host-only cookie, tokens in a server-side store, refresh single-flight, logout revokes with the client that logged in. The store keeps sessions in process memory, one replica (Q2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-12-09, this spec; store 2026-12-12, maintainer (Q2)           |
| AD-09 | `packages/api-client` (`@knotum/api-client`, server-only) generated with `openapi-typescript` from an `openapi.json` vendored from an API **release tag**, never a branch. The runtime library is `openapi-fetch` (Q6). **Amended 2026-12-15 by the maintainer:** until the API's next release, a screen slice's draft PR may vendor the contract from a knotum/api PR branch with the explicit `sync --unreleased <branch>`; `source.json` then names no tag, and the contract test stays red until `sync <tag>` vendors the release, so such a contract never merges.                                                                                                                                                                                                                                                                                                                                                             | 2026-12-09, this spec; runtime 2026-12-12, maintainer (Q6)         |
| AD-10 | The domain-free server helpers both apps need move from `apps/marketing` into `packages/server` (`@knotum/server`): `createLogger`, `loggable`, `compact`, `clientIdFromHeaders`, `createSweeper`, `createRateLimiter`. The booking keeps its limiter instance, `ANTI_SPAM`, `maskEmail` and its log; `lib/env.ts` and `lib/health.ts` stay one copy per app, as their schemas differ.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-12-09, this spec                                              |
| AD-11 | Admin components go into `@knotum/ui` without a new runtime dependency, extending what exists: status tones on `Tag`, `NavLink` variants for the side navigation and the filter tabs, a native checkbox, the defer menu as a popover with buttons, native date and time inputs (the iPad's own pickers).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-12-09, this spec                                              |
| AD-12 | Routes follow the navigation labels under the prefix `/admin`: `/admin/abrechnen` (A2), `/admin/rechnungen` (A3, state in search params); `/login` serves the whole app; `/` redirects by role, the admin to `/admin/abrechnen` until A1 exists. The prefix is this spec's reversible decision for the portal (AD-07); the student area gets its own when it comes (no roadmap goal yet). The navigation model holds all seven entries with their goal and renders only shipped ones.                                                                                                                                                                                                                                                                                                                                                                                                                                               | 2026-12-09, this spec; prefix 2026-12-12, this spec                |
| AD-13 | Reads are Server Components per request through the session's client; each write is a server action calling one API operation and then `refresh()`. The quote and the cancellation, invoice and top-up previews are POST reads under `billing:read` that store nothing: a dialog calls them through a server action that only reads, without `refresh()` and without a write log line. No client-side data cache, no optimistic amounts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-12-09, this spec                                              |
| AD-14 | "Rechnung erstellen" opens a check: the API's preview with positions, total, blockers and warnings. Confirming sends the previewed lessons with the preview's fingerprint; `preview_outdated` reloads the check and never creates (roadmap deviation 2, `billing.md` PD2).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-12-09, this spec; 2026-12-12, maintainer (Q8)                 |
| AD-15 | No checkbox per row: whether a lesson is billable is decided when it is ticked (held, a no-show, a cancellation billed or with "Kulanz"). An invoice takes every lesson of a `ready` block as the preview lists them, and deferral works per block (L7); the roadmap's "picks the lessons and defers the rest" is met by the ticks and the block's deferral.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 2026-12-12, maintainer (Q8)                                        |
| AD-16 | Openers: A2's header gets "Termin eintragen" (A4); "Absage < 24 h" on a not-confirmed lesson stays the mockup's one click: the cancellation route with `kind` `family`, `status` `cancelled`, `billable` true and no time (`billing.md` decision AC); "Absage eintragen" in the popover opens B4 for kind, time, channel and the billing decision. **Amended 2026-12-10:** B4 no longer replaces the one click, as the API takes a family's late cancellation without a time. In goal 1 B4 opens only from the popover of a lesson A2 lists (a row of a block or of "Noch nicht bestätigt", L2): a no-show or a cancellation with "Kulanz" is recorded straight from a lesson nobody confirmed yet, and recording it confirms the lesson (`billing.md` decision AA); cancellations of upcoming lessons come with scheduling (B1, goal 2), as the mockups plan, and until then the maintainer handles an early cancellation by hand. | 2026-12-10, this spec; 2026-12-12, maintainer (Q9)                 |
| AD-17 | The popover and A4 edit the lesson's own rate per hour, not an amount; "Betrag" is the API's amount, read-only (`billing.md` PD3: no flat price per lesson), and for an unsaved change the answer of `POST /billing/lessons/quote` (SF5-5), which names the lesson an edit changes. Duration in quarter hours: the chips 30, 45, 60, 90 plus a field for any other quarter hour; "Ende" follows from start and duration.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 2026-12-09, this spec                                              |
| AD-18 | A3 shows drafts (chip and tab "Entwürfe" while any exist) and offers per state only the actions the API supports ([A3](#a3-rechnungen)). Resend and reminders stay in sevDesk, and a Storno made there is recorded with `mark-cancelled` (Q13).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | 2026-12-09, this spec; 2026-12-12, maintainer (Q13)                |
| AD-19 | Light theme only: no `ThemeProvider` (its inline script would need the CSP nonce, and the light tokens sit on `:root`). Designed for 1024 px and wider (iPad landscape, desktop); narrower widths stack the navigation above the page and stay usable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 2026-12-09, this spec                                              |
| AD-20 | Agents never run the portal against a real API or sevDesk: its real client secret lives only in its Dokploy Compose project, never in a checkout's env file, so dev, e2e and smoke run against the stub (Q7). Tests use a standalone HTTP stub typed against `@knotum/api-client`'s `paths`, fed by one synthetic fixture module that component tests read too. Not MSW, as `foundation-refactor.md` chose in July: the production server under Playwright is a separate process MSW cannot intercept. The maintainer checks against the stub or a local API (`just seed-demo`; from SF5-4 also `SEVDESK__MODE=fake`).                                                                                                                                                                                                                                                                                                              | 2026-12-09, this spec; secret 2026-12-12, maintainer (Q7)          |
| AD-21 | The admin uses the existing type scale: body `text-small`, metadata `text-caption`, page title `text-h4`, region headings `text-title`; no new size tokens in goal 1. Reason: the mockups are denser than the website, and a size outside the scale is a ratcheted bypass.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 2026-12-09, this spec                                              |
| AD-22 | The subjects and their sevDesk parts get a screen of their own, `/admin/faecher` with the entry "Fächer" after "Rechnungen" (L12). No mockup draws it; it follows the lists of A2. It extends AD-12's seven entries by one and belongs to goal 1, as lessons without a linked subject cannot be invoiced.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | 2026-12-30, maintainer (knotum/api#511); route and place this spec |

## Rules of the arc

- **Tokens stay on the server.** No access token, refresh token or client secret in HTML, the RSC payload, a client
  component's props, a log line or browser storage. Only `modules/auth/server` and `@knotum/api-client`'s
  `service-token.ts` (both server-only) hold them. `requireSession()` returns a frozen `{ userId, partyId, roles }`;
  the tokens stay in the store, marked with React's taint API (`experimental.taint`) as a second guard, whose
  presence the server checks at start. **Decided 2026-12-21 by the maintainer:** both stay until a replacement gives
  the same protection.
- **Every page, route handler and server action checks the session itself**, under `admin/` with the admin role.
  `proxy.ts` only redirects early, and a layout does not re-render on client navigation (Next's authentication guide,
  "Layouts and auth checks").
- **Fail closed on the API.** Token and `/auth/me` bodies are parsed with `zod/mini`; every call has `redirect:
"error"`, `cache: "no-store"` and the timeout of its operation; an answer off the contract is an error state, never a
  default.
- **Branch on the error `code`**, never on `detail` (the API's ADR 0006); each code a screen meets has its German
  message in `content/` ([_Error codes_](#error-codes)).
- **Never retry a write blindly.** After a timeout or a 5xx on a write, re-read; an invoice in `unknown` is resolved
  by `reconcile` (`billing.md`, "Create"). After an answer that did not succeed, every field keeps what was entered:
  such a form submits through `lib/submit-form.ts`, as a form's own `action` resets it. An answer that never reaches
  the browser counts as unclear too (`uncertainWhenLost`, same file): the form stays and says so. From the submit until
  the answer no field of a lesson's dialogs, of the calendar's "Zuordnen" or of the deferral changes, by hand or by an
  API read, so an answer never stands beside values that were not sent; the fields are `readOnly`, never `disabled`,
  which would take the focus.
- **One click, one write.** Once a row left a list, focus moves to the row in its place (to `<main>` after the last
  one), never to a button that writes, and for half a second no row of the page sends anything, its buttons dimmed
  (`lib/list-change.ts`): the second click of a double click lands on a row nobody chose. The same holds when a form, dialog or popover over the rows closes
  (`useHoldOnClose`).
- **Money is shown, not computed** (AD-03): one formatter for cents, one for minutes, no arithmetic on amounts; an
  amount the API does not send is not shown.
- **Full names** of students and payers everywhere; **no help text** in the interface (mockups README).
- **No personal data in logs.** One `[auth] <outcome>` line per login attempt and one `[admin] <operation>
<outcome>` line per write, with ids only: no name, e-mail, note or amount.
- **The contract comes from a release.** `openapi.json` is synced from an API release tag only; a screen slice
  starts once its operation is in a released contract. **Amended 2026-12-15 by the maintainer:** until the API's next release, a
  screen slice may start as a draft on a contract from an API PR branch (`sync --unreleased`, AD-09); it merges only
  once a release carries the operation.
- **Module rules** of `AGENTS.md` hold in `apps/portal` (`moduleBoundaries`); `packages/server` and
  `packages/api-client` use `packageBoundaries`.

## Target shape

```text
apps/portal/                          @knotum/portal, Next.js 16; dev port 3001, Playwright 3101 (package.json, playwright.config.ts)
  public/                             favicon and icons (the Dockerfile copies public/)
  src/
    app/
      layout.tsx                      fonts before globals.css; await connection(): every route dynamic (CSP nonce)
      admin/layout.tsx                AppShell; each page, route handler and action under admin/ calls requireSession()
                                      with the admin role
      admin/abrechnen/page.tsx        A2
      admin/rechnungen/page.tsx       A3: ?status, ?q, ?seite, ?rechnung
      admin/rechnungen/[id]/rechnung.pdf/route.ts   requireSession(), streams the API's PDF (SF6-7), no-store
      login/page.tsx                  works before hydration
      error.tsx, global-error.tsx, not-found.tsx    on @knotum/ui/layout/status-page
      health/route.ts
      robots.ts                       disallow all
      page.tsx                        redirect by role: the admin to /admin/abrechnen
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
  contract/source.json                { tag, commit, sha256 }
  src/schema.ts                       generated, never edited
  src/index.ts                        createKnotumApiClient({ baseUrl, fetch }); timeouts per operation
  src/service-token.ts                client_credentials token, cached per client id; takes id and secret as arguments
  stub/                               the synthetic API for dev and e2e (portal, later the website's registration form)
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

- **Cookie:** `__Host-knotum-portal` in production, `knotum-portal` in development (cookies ignore ports, and the
  website shares `localhost`); `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production, no `Domain`. The value is
  32 random bytes (base64url), new at every login; `Max-Age` is the login response's `refresh_expires_in`.
- **Store:** a `SessionStore` interface; v1 keeps sessions in process memory on `globalThis` under a `Symbol.for`
  key (Next bundles server code more than once); one replica. A restart ends every session (Q2).
- **Login:** `POST /api/v1/auth/token` (`grant_type=password`, client by HTTP Basic), then `GET /api/v1/auth/me`. In
  goal 1 only role `admin` with `billing:read`, `billing:write` and `crm:read` gets a session. `invalid_grant` (a wrong
  password or a locked login), `invalid_scope` and a login without the admin role show the same neutral message and
  count against the throttle; each is logged as its own outcome, and a session of another role is revoked after the
  response (`after()`). **Decided 2026-12-21 by the maintainer:** the message is the one in `content/login.ts`,
  and whether an account exists stays private. So status, cookies and redirect are the same, and the message comes at a
  multiple of 500 ms after the start. That narrows what the extra `/auth/me` of a login without the role shows in the
  answer's time; it does not remove it, and the API's own times stay the API's. Only
  `invalid_client` and `unauthorized_client`, checked before the password, show "not available". The form caps the
  e-mail at 254 and the password at 128 characters, as the API does. A login that carries a session cookie deletes and
  revokes that session first.
- **After login** always `/`, which sends the admin to `/admin/abrechnen`; a return path only when it equals a route
  of `lib/routes.ts`.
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
  `unauthorized_client`; none of these depends on the account. **Decided 2026-12-21 by the maintainer:** the message
  over the limit is the one in `content/login.ts`; it asks to wait a few minutes and does not compute the exact wait.
- **Lockout and second factor:** the API locks a password login per account after 5 failures for up to 15 minutes.
  The admin account logs in with the provider's published address, so anyone who knows it can lock the account that
  long, which the maintainer accepts (Q3, A-U7). TOTP for the admin role comes later; turning sending on waits for it
  (AD-04).
- **CSRF:** `SameSite=Lax` plus Next's origin check on server actions; no GET changes state.
- **`proxy.ts`:** sets the CSP on every response; redirects to `/login` without a session cookie, except `/login`,
  `/health`, `/robots.txt`, `_next/static`, `_next/image`, the icons and the navigation's logo (`/logo-icon.png`, which
  `_next/image` fetches without a cookie). **Amended 2026-12-21:** a prefetch is
  redirected like the navigation it prepares; the former exemption let any client skip the early redirect with one
  header. **Amended 2026-12-22:** a server action's call (`POST` with `next-action`) passes without a cookie: a redirect
  here would reach the browser as a lost answer, so an expired cookie would make a write read as "may have happened".
  The action's own `requireSession()` answers with the login. The header opens nothing, as every action that needs a
  session and every page checks it itself.
- **CSP:** `default-src 'self'; script-src 'self' 'nonce-{n}' 'strict-dynamic'; style-src 'self' 'nonce-{n}';
style-src-attr 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none';
base-uri 'none'; form-action 'self'; frame-ancestors 'none'`; plus `X-Frame-Options: DENY`,
  `X-Robots-Tag: noindex, nofollow` and the shared headers.
- **Env** (`lib/env.ts`): `KNOTUM_API_CLIENT_SECRET` is the switch. Absent or empty means "not configured" on
  `/login`, whatever `KNOTUM_API_URL` and `KNOTUM_API_CLIENT_ID` hold. With a secret, the URL (https outside
  localhost) and the client id must be valid, or the server stops at start. The real secret lives only in the portal's Dokploy
  Compose project, never in a checkout's env file (Q7); `.env.example` names the three. `turbo.json` passes them through,
  so a shell can point `just dev` at the stub; `playwright.config.ts` sets them for e2e and the smoke.

### API client

- **Generation:** `openapi-typescript` (dev dependency) writes `src/schema.ts`. The slice first proves it runs under
  the workspace's TypeScript 7; if not, it isolates the generator's own TypeScript and gives the reason in the PR.
- **Runtime:** `createKnotumApiClient` on `openapi-fetch` (Q6) over the generated `paths`: `baseUrl` required,
  injected `fetch`, `redirect: "error"`, `cache: "no-store"`, an `x-request-id` per call, after the booking's
  `cal-client.ts` (abort timeout, typed causes). A call of a session that ended meanwhile is not sent (`RequestNotSent`)
  and redirects to `/login`; it never counts as a write that may have happened. The token endpoint is form-encoded and its errors use the API's
  envelope, not RFC 6749.
- **Timeouts** in one table per operation: 10 s for reads, the blocks and their summary, the quote, the cancellation
  preview and record, deferrals, settle and lesson writes, which work on stored data; 120 s for the invoice preview,
  create, send, the PDF, the manual invoice, top-up preview and create, reconcile, refresh, discard, mark-cancelled,
  `accept-sevdesk-amount` (up to three sevDesk reads, then one short write; an API error changes nothing), which call
  sevDesk (the API's transport bounds each phase of a request at 30 s). A timeout on create or send shows "being
  checked" and re-reads; a timeout on "Betrag übernehmen" re-reads the invoice, and a retry is harmless, as the same sum
  changes nothing.
- **Sync:** `pnpm --filter @knotum/api-client sync <tag>` fetches `openapi.json` at that release tag of the public
  API repository, writes `source.json` (`tag`, `commit`, `sha256`) and regenerates; `sync latest` takes the highest
  release tag. A branch or SHA is refused. **Amended 2026-12-15 by the maintainer** (AD-09): `sync --unreleased <branch>` takes a
  branch for a draft, warns loudly and writes `source.json` without a tag (`unreleased`, `branch`, `commit`,
  `sha256`); the contract test fails while `source.json` names no release tag.
- **Drift fails a check:** a freshness test regenerates in memory and compares with `src/schema.ts`;
  `apps/portal` has `"typecheck": "next typegen && tsc --noEmit"`, so `turbo run typecheck` fails on a removed or
  renamed operation or field; a weekly CI job syncs the API's latest release into its own checkout and runs that
  typecheck, so a breaking API release turns red before anyone clicks.

### A2 Abrechnen

| Region                                | Data (from the API)                                                                                                                                                                                                                                                                                                                              | Actions                                                                                                                                                                                                                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header                                | ready blocks, their sum, deferred blocks (`GET /billing/billable-payers/summary`: `ready_count`, `ready_total_cents`, `deferred_count`)                                                                                                                                                                                                          | "Termin eintragen" (A4)                                                                                                                                                                                                                                                                        |
| Noch nicht bestätigt                  | count (`total`); **Amended**: lessons nobody confirmed from 30 min before start (`GET /billing/lessons?holdable=true&confirmed=false`): day, time, full name, subject, minutes, status; "Abgesagt" on a `cancelled` row the import made from the calendar, a mark for a `calendar_state` of `vanished` or `changed` (Q16)                        | duration chips; "Gehalten" (`held` with the minutes); "Ausgefallen" (`not_held`); "Absage < 24 h" (one click, AD-16); the row's day, time and name, as one button ("Termin bearbeiten"), open the popover (L2, Q9); the row itself is no button, as it holds the chips and the outcome buttons |
| Bereit: one block per payer and route | blocks in state `ready` or `blocked`: payer (`payer_name`), students, marks from route and blockers; rows: day, time, full name, subject, minutes ("geplant N Min." when they differ), a cancellation chip, amount; block sum (`total_cents`)                                                                                                    | row opens the popover; "Zurückstellen" with until-date; "Rechnung erstellen · sum" (check, AD-14) on a `ready` block                                                                                                                                                                           |
| Zurückgestellt                        | blocks in state `deferred`: `payer_name`, `lesson_count`, `total_cents`, `deferred_until`, their marks                                                                                                                                                                                                                                           | "Jetzt abrechnen" ends the deferral                                                                                                                                                                                                                                                            |
| Vorkasse bald aufgebraucht            | family (`payer_name`), balance (`balance_cents`) and top-up size (`default_topup_cents`) of each account from `GET /billing/prepaid-accounts?low_credit=true` (A-B21; an account with a top-up pending is not flagged and leaves the card); hours left and total after the API's M20 (A-B16); no date the credit lasts until (the API's P2; Q16) | "Neue Vorkasse-Rechnung" (top-up check, then create)                                                                                                                                                                                                                                           |
| Aside                                 | ready sum and count (the summary); open invoices: count and outstanding sum (`GET /billing/invoices/summary`), the first items of the view `overdue`, a dunning level as their chip (I1, as the mockup)                                                                                                                                          | "Alle erstellen" (one check for every ready block, L8); "Alle Rechnungen" (A3)                                                                                                                                                                                                                 |

- **"Noch nicht bestätigt" from 30 minutes before the start.** **Amended 2026-12-17 by the maintainer** (knotum/api
  SF2-8): the API takes a lesson as held only from 30 minutes before its start (`lesson_not_started` before), so the
  region lists a lesson from then, no longer only once it ended (L1). "Ausgefallen" and the billed "Absage < 24 h"
  apply from then as well.
- **Marks and states are the API's**, never site rules (`billing.md` "Open lessons per payer", decision AN): BuT is
  route `manual` (blocker `manual_payer`), prepaid is route `prepaid` (`prepaid_payer`), no sevDesk contact is the
  blocker `no_sevdesk_contact`; each other blocker shows its message. A `blocked` block offers no "Rechnung erstellen";
  a BuT or prepaid block gets the actions of Q12 (L11). One payer can have two blocks, one per route; a lesson without a
  stored payer forms its own block under its student (`payer_missing`), which cannot be deferred and stays blocked until
  `resolve-payer` stores the lesson's payer (A-B20); the row's popover offers "Neu ermitteln" for it (Q16). The header's
  and the aside's numbers are the summary's and leave blocked blocks out.
- **The cancellation chip** stands under the duration, before the amount, and comes from `cancellation.kind` and `status`, never from times: `family` with `cancelled`
  reads "Absage < 24 h", `no_show` reads "Nicht erschienen".
- **The check:** the API's preview of every lesson of the block (`POST /billing/invoices/preview`, SF5-4; AD-15):
  positions with their texts and amounts, the total, every blocker (create disabled) and the warnings, which block
  nothing: `payer_changed` (confirming keeps the stored payer, "Neu ermitteln" calls
  `POST /billing/lessons/{id}/resolve-payer` and reloads the check) and, while sending is on, `no_invoice_recipient`
  (the draft can be created, but not sent; pending the API's M13). Confirming creates a draft
  (`POST /billing/invoices`); with `sending_enabled` a second server action then sends it
  (`POST /billing/invoices/{id}/send`, I4), so create and send stay one API operation each (AD-13). Outcomes: the
  invoice in state `created` (a link to A3), `failed` (sevDesk refused the write; its lessons are open again) or
  `unknown` (open: a mark of its own, reconcile in A3 before anything else); in the API's dry run a `200` with the planned draft ("Probemodus", never
  shown as created); the refusals `preview_outdated` (the check reloads), `lesson_charged`, `invoice_blocked` and
  `mixed_payers`; `sevdesk_unavailable` and `sevdesk_refused` from the API's sevDesk reads. After a create, the send's
  outcomes: sent; created but not sent (`failed`: "Senden" again in A3; `unknown`: "Abgleichen" in A3; a refusal,
  `invoice_sending_off`, `no_invoice_recipient` per the API's M13 or, per its M22, `invoice_state` for a draft with
  drift). Each in its own words. **Decided 2026-12-21 by the maintainer:** the check is the confirmation, and an
  outcome that is still open (`unknown`, or no usable answer) is marked as such, never worded as a failure, and leads
  to A3 to be settled first. An outcome or a note stays for half a second at least, whatever the second click hits.
  **Decided 2026-12-22 by the maintainer:** the planned invoice, the dry run's too, never shows one of the `[%...%]`
  placeholders sevDesk fills when it renders: a short text says what will stand there, a general one stands for an
  unknown placeholder, and no number or date is worked out here (AD-03).
- **Popover "Termin bearbeiten":** subtitle full name and planned time; Datum, Beginn, Dauer, Ende (derived), own rate
  (empty: the student's rate or the default), Betrag (read-only, the API's), Notiz; "Speichern" sends one `PATCH` with
  the changed fields only; a lesson charged on an invoice (its active charge names an `invoice_id`) opens read-only,
  while a prepaid charge stays editable and follows the change; "Absage eintragen" opens B4; a row of a `payer_missing`
  block (a billable lesson without a stored payer) also offers "Neu ermitteln"
  (`POST /billing/lessons/{id}/resolve-payer`, Q16); a not-confirmed row never does, as a lesson that is not billable
  stores no payer (`billing.md` SF2-4).
- **Regions:** an empty region is not rendered, except "Bereit", which says that nothing is ready. Each region is a
  `<Suspense>` inside a `catchError` boundary (`next/error`) whose fallback offers `retry()` as "Erneut laden".
- The navigation footer (S6) shows "Abgeglichen <time>" from `calendar_import.succeeded_at` of
  `GET /billing/sync-status` (SF4-4). **Decided 2026-12-21 by the maintainer:** an import that was not today (Berlin
  day) shows its date as well ("Abgeglichen 14.12., 15:04"), also in a tab left open past midnight. The footer shows no
  `failure`; it is one of a closed set of codes (`calendar_unavailable`, `sevdesk_unavailable`, `sevdesk_refused`), never
  a text to match.

### A4 and B4

- **A4 "Termin eintragen":** Schüler (students by full name), "Rechnung an" (read-only: the name is the quote's
  `payer_name` once student, date and duration are set; `ambiguous` from `GET /billing/students/{id}/payer` is a mark;
  no payer means the student pays), Fach
  (`GET /billing/subjects`, SF5-5), Datum, Beginn, Dauer, own rate (optional), Betrag (read-only, the quote's), Notiz,
  "Als gehalten abhaken". "Eintragen" sends one `POST /billing/lessons`, with `status` `held` when the box is on
  (SF2-4); `lesson_already_exists` says so, and any other refusal is shown until an input changes. **Decided 2026-12-21
  by the maintainer:** the dialog starts with 60 minutes, no subject and an empty own rate (the student's regular
  rate); its copy is the one in `content/lessons.ts`. **Amended 2026-12-26 by the maintainer (#466)**.
  Preselect "Als gehalten abhaken" only if the API's quote says `holdable` and the start has arrived by the portal
  server's clock when it receives the quote. During the 30 minutes before the start (knotum/api#481) the maintainer
  can still tick it by hand. "Eintragen" waits for the quote. Without an answer there is no automatic tick.
  A manual tick counts only for that start. A box unticked by hand stays so. For half a second after a quote
  "Eintragen" sends nothing, so the second click of a double click never stores a tick or an amount nobody saw. A lesson
  ticked as held is billed as it is, so it is sent only while the quote for exactly these inputs is on screen; until
  then the dialog says that the amount loads or could not be loaded, and loads it again on request.
  A payer read that failed says so, and a failed re-read of what the dialog offers never closes it.
- **B4 "Absage eintragen":** opened from the popover of a lesson A2 lists (a row of a block or of "Noch nicht
  bestätigt", L2; AD-16); student, subject, day and time; kind ("Familie sagt ab", "Ich sage ab", "Nicht erschienen").
  The fields follow the kind, as the API's cancellation route allows (`billing.md`, "Cancellations"):
  - "Familie sagt ab": "Abgesagt am" (date and time; defaults to now, cut to the whole minute, only for a lesson that
    has not started, otherwise required; the site's server decides as B4 opens, by its own clock and the lesson read
    anew, and a failed read leaves the field empty); "Über" (WhatsApp, Telefon, E-Mail, optional); "verspätet" or
    "rechtzeitig" (`cancelled` or `not_held`; preselected only from the API's `notice`, Q10); for "verspätet" the
    "Abrechnung" ("Berechnen" with the API's amount, or "Kulanz").
  - "Ich sage ab": "Abgesagt am" (required) and "Über"; no "Abrechnung" (`not_held`, not billable).
  - "Nicht erschienen": no time and no channel; the "Abrechnung".

  The banner shows the preview's `minutes_before`, worded as hours or days, and the API's suggestion (its M12, Q10); the
  preview (`POST /billing/lessons/{id}/cancellation/preview`) reloads when kind or "Abgesagt am" change - the maintainer
  decides. **Decided 2026-12-21 by the maintainer:** a new time asks for the suggestion anew, also over a stored
  decision; a choice made in this dialog holds ("Berechnen" or "Kulanz" together with the "verspätet" it needs), and
  B4 flags it when it does not fit the new `notice`. A new
  cancellation needs its time. A family's cancellation stored without one (the one click "Absage < 24 h") can be
  supplemented without a time: B4 says that none is recorded and never makes one up. "Berechnen" is sent only while
  the preview's amount for exactly this kind and time is on screen; a preview that failed says so and loads again.
  A choice made here, or one still open, is not sent either while the preview is on its way: only that says whether the
  one fits, and it may check the other.
  For half a second after its answer, which may check another choice, "Absage speichern" sends nothing. "Grund" offers the mockup's chips without "krank": "Notfall", "Schule", "Sonstiges", one optional choice,
  stored with the cancellation; illness is recorded as "Notfall" or "Sonstiges", so no health data is stored, and B4 has
  no note field, as the lesson's note stays in the popover (Q11). The chips show only while the status is `cancelled` (a
  late family cancellation or a no-show), as the API takes a reason only then; they come with its SF2-5b once the
  maintainer confirms its M21 (A-B29), and until then B4 shows none. "Absage speichern" sends
  `PUT /billing/lessons/{id}/cancellation` with `kind`, `cancelled_at`, `channel`, `status`, `billable` and, from
  SF2-5b, `reason` in one call (a `PUT` without it clears it). B4 opened on a lesson with a recorded cancellation starts
  from its stored `cancellation` (kind, `cancelled_at`, channel, status, `billable` and, from SF2-5b, `reason`), as the
  `PUT` replaces them all; these are stored values, not a preselection (L6). The outcome stays in the dialog until
  "Schließen", also when the lesson's row left its list; focus then goes to that list's heading (#433). A recorded `cancelled` (late or a no-show)
  makes the API set "Abgesagt" in Outlook once its job is live (SF2-7); any other cancellation writes nothing there, and
  the maintainer deletes that appointment. Hidden in goal 1: "Ersatztermin anbieten" (goal 2) and "Betrifft" (goal 3).

### A3 Rechnungen

- **Header:** open count, outstanding sum and overdue count from `GET /billing/invoices/summary` (the counts of the
  views `open` and `overdue`, the open sum); "sevDesk · Stand <time>" from its refresh time, hidden while the API has
  none (until its scheduled refresh, SF6-5).
- **Filters:** tabs as `NavLink` tabs (`?status=`), each with the API's count, mapped to the API's `view`: "Alle"
  (`all`), "Entwürfe" (`draft`, while any exist), "Offen" (`open`: open, partly paid, overdue), "Überfällig"
  (`overdue`), "Bezahlt" (`paid`), "Storniert" (`cancelled`: cancelled and discarded, the latter with the chip
  "Verworfen"). No tab for `attention`, which the mockup does not draw: its items appear under "Alle" with their state
  chip (A-B24: pending, unknown, needs check, a mark, a draft whose send is open or failed). Search `?q=` (number,
  recipient; the API matches no student). A new filter or search goes to page 1.
- **Table:** fixed column widths, ellipsis on the recipient, which wraps where its column is narrow: Status (`display_state`, a dunning level replacing its text
  from SF6-6, with marks for `drift`, from SF6-5 `sevdesk_missing` and, on an issued top-up from SFP-2b,
  `sevdesk_amount_differs`), Nummer (`sevdesk_number`), Datum (`invoice_date`), Empfänger (`payer_name`; "Vorkasse" for
  `kind` `topup`, "BuT" for `kind` `manual` from SF6-9), Termine (`lesson_count`; a top-up its `topup_minutes`), Fällig
  (`due_on`), Betrag (`total_cents`); newest first; 50 per page with the pager at the bottom (`?seite=n` is
  `offset=(n-1)*50`, `limit=50`; the pager reads `total`). The number is a link to `?rechnung=<id>`, which opens the
  detail in the aside (below 1024 px it follows the list). **Decided 2026-12-22 by the maintainer:** a click anywhere
  on the row opens it as well, and the row shows a hover state; the number stays the row's one link and its one tab
  stop, and a click with a modifier key (a new tab) counts on it alone. The selected row carries `aria-current="true"`. Beside the
  detail the list gives up "Datum" and "Fällig" below 1280 px and "Termine" below 1536 px, so that status, number,
  recipient and amount stay whole without scrolling sideways; closing gives the focus back to the number. The list
  holds the invoices the knotum API created; older ones stay in sevDesk (`billing.md` M18; Q16).
- **Detail** (`GET /billing/invoices/{id}`): number (none for a draft), date, recipient, state chip (a dunning level
  replaces its text, from SF6-6), amount and due label, part payment (`paid_cents`, `open_cents`), a drift mark,
  positions, the history the API stores (created, sent, paid, overdue since, the dunning level, cancelled or
  discarded); for a top-up its usage from the account's statement (`GET /billing/prepaid-accounts/{id}/statement`,
  SFP-1c, a `Meter`; hours after M20). The candidates of an `unknown` invoice show in the answer of "Abgleichen"
  (I3).
- **Actions per state:**

| State                      | Actions                                                                                                                                                                                                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| draft                      | "Aktualisieren" (`refresh`); "In sevDesk öffnen"; "Entwurf verworfen" records `discard` once the draft is deleted in sevDesk (from SF6-5 the API reports `sevdesk_missing`); "Senden" while `sending_enabled` and `send_state` is none or `failed` (I4); "Abgleichen" while `send_state` is `pending` or `unknown` |
| open, overdue, partly paid | "Aktualisieren" (`refresh`); "PDF" (SF6-7); "In sevDesk öffnen"; "Storno eintragen" records `mark-cancelled` once the cancellation exists in sevDesk (Q13)                                                                                                                                                         |
| needs check                | "Storno eintragen"; "Aktualisieren"; "In sevDesk öffnen"                                                                                                                                                                                                                                                           |
| top-up, amount changed     | "Betrag übernehmen" (`accept-sevdesk-amount`, while `sevdesk_amount_differs`, SFP-2b)                                                                                                                                                                                                                              |
| paid, cancelled            | "PDF" (SF6-7); "In sevDesk öffnen"                                                                                                                                                                                                                                                                                 |
| pending, unknown           | "Abgleichen" (`reconcile`)                                                                                                                                                                                                                                                                                         |
| failed, discarded          | none (final; a failed invoice's lessons are open again in A2)                                                                                                                                                                                                                                                      |

"PDF" waits for the API's SF6-7 (its M24); until then "In sevDesk öffnen" is the way to the document. "Aktualisieren"
stays until the API's scheduled refresh ships (SF6-5, pending its M17). A recording the API refuses says so and
changes nothing. `invoice_state` may mean that the page was out of date: it is read again, and the message says so.
`invoice_reconcile_too_early` says that sevDesk may still be saving the draft, by the API's clock (three minutes for a
`pending` invoice, 15 for an `unknown` one); the site compares none. An answer outlives a failed re-read, and one whose invoice is no longer open
shows above the list with the invoice's name.

Status tones (U1, on `Tag`): `positive` (paid; B4 "kostenlos"), `caution` (partly paid, needs check, pending,
unknown; A2 "Absage < 24 h", "Nicht erschienen", "Abgesagt", a vanished or changed appointment; B4 "unter 24 h"),
`critical` (overdue, a dunning level, failed), `info` (prepaid), `outline` (open), `neutral` (draft), `neutral`
with `struck` (cancelled, discarded). B4's "kostenlos" and "unter 24 h" show only from the API's `notice` (Q10).

### Error codes

`content/` holds a message for each code a screen meets: the not-confirmed rows (L1: `lesson_charged`,
`prepaid_account_closed`, `lesson_not_found`, `lesson_not_started`, `validation_error`); the popover and A4
(`lesson_already_exists`, `rate_not_quarter_hour`, `lesson_not_billable`, `lesson_charged`, `prepaid_account_closed`, `unknown_student`, from the
create's and the PATCH's contract `lesson_not_started`, and from the create's `validation_error`); B4 (`lesson_charged`, `prepaid_account_closed`, and the
request model's `validation_error` for a combination off the API's table); L7 (`deferral_not_after_today`,
`party_not_found`, and from the put's contract `validation_error`); L9 and L11 (`topup_amount_out_of_range`, `prepaid_account_not_found`, and per the API's M19
`sevdesk_invoice_not_recordable`); L10 (`calendar_event_not_assignable`, `calendar_event_already_assigned`,
`calendar_alias_already_exists`, and from the assign's contract `lesson_already_exists`, `unknown_student`,
`calendar_event_not_found` and `validation_error`); L12 (`subject_part_changed`, `sevdesk_part_unknown`, `subject_not_found`,
`sevdesk_unavailable`, `sevdesk_refused` and `validation_error`); the check, A3 and the send (`preview_outdated`, `lesson_charged`, `invoice_blocked`,
`mixed_payers`, for the check's "Neu ermitteln" `prepaid_account_closed`, `invoice_state`, `invoice_sending_off`, `no_invoice_recipient`, `sevdesk_unavailable`,
`sevdesk_refused`, and from the recordings' contract `invoice_not_found`, `invoice_reconcile_too_early` and `prepaid_account_closed`); the login (`invalid_grant` and `invalid_scope` share the neutral message; `invalid_request` and
`validation_error` show it too). The preview's blockers (`lesson_not_open`, `lesson_not_ended`, `payer_ambiguous`,
`payer_missing`, `no_sevdesk_contact`, `manual_payer`, `prepaid_payer`, `subject_without_part`) and its warnings
`payer_changed` and `no_invoice_recipient` get a message each; the codes the API sends on a block mark it in A2
(`no_invoice_recipient` shows only in the check and the send). A code without a message shows the generic error and is
logged.

For a lesson, the message for `prepaid_account_closed` refuses the change, not the lesson: the API still takes what leaves
its charge as it is, such as a note or another time on the same day.

## Requirements

### Phase S - Platform

**S1 - Server kit.** _(now)_

- _Technique:_ AD-10: `createLogger`, `loggable`, `compact` (`apps/marketing/src/lib/log.ts`), `clientIdFromHeaders`
  (`modules/booking/server/client-id.ts`), `createSweeper` and `SWEEP_INTERVAL_MS`
  (`modules/booking/server/sweeper.ts`) and `createRateLimiter` with `RateLimitResult`
  (`modules/booking/server/rate-limit.ts`) move into `packages/server`, each with its generic tests; the booking's
  limiter, `ANTI_SPAM`, `maskEmail` and their tests stay and import from `@knotum/server`. `packageBoundaries` for the
  package; its Vitest project and the `AGENTS.md` glob; `AGENTS.md` "Where to look" names `@knotum/server`. As the
  arc's first slice it fills the "Portal (`apps/portal`)" row of `docs/testing.md` ("no contract yet") with the
  admin's rows ([_Test contract_](#test-contract)), adds `packages/server` and `packages/api-client` to the areas, and
  names `apps/portal/src` (logic, component) and `apps/portal/e2e` against the stub (page) in the layers table.
- _Check:_ none visible.
- _Tests:_ the moved tests; none new.
- _Acceptance criteria:_
  - [x] Generic tests move, booking tests stay; no test logic changes; `just verify` green.
  - [x] `packages/server` imports nothing from an app (`packageBoundaries`).

**S2a - Shared headers.** _(now; `refactor:`)_

- _Technique:_ `securityHeaders` from `apps/marketing/next.config.ts` into `packages/config/next/`; the env-access
  ESLint rule from `apps/marketing/eslint.config.mjs` into `packages/config/eslint/` as `envAccess()`; marketing uses
  both.
- _Check:_ none visible.
- _Tests:_ none (configuration).
- _Acceptance criteria:_
  - [x] Marketing's response headers from a production build, before and after, in the PR: byte-identical.

**S2b - App scaffold.** _(after S2a)_

- _Technique:_ `apps/portal` on the shared presets with `envAccess()`, `lib/env.ts` ([_Session_](#session), Env),
  `instrumentation.ts`, `/health`, `robots.ts`, `public/`, `error.tsx`, `global-error.tsx` and `not-found.tsx`
  (fonts before `globals.css`), the root layout without `ThemeProvider` and with `await connection()`, `proxy.ts` with
  the CSP; the `typecheck` script; ports in `package.json` and `playwright.config.ts`, whose `webServer.env` sets the
  three `KNOTUM_API_*` to the stub; `.env.example` names the three; `AGENTS.md` names `apps/portal` in "Where to
  look" and in the env and `content/` conventions.
- _Check:_ `http://localhost:3001` shows the placeholder page; `/health`; the response headers.
- _Tests:_ headers (page layer, smoke).
- _Acceptance criteria:_
  - [x] The `next build` route list shows no static page apart from `robots.txt` and the icons.
  - [x] The smoke logs no CSP violation on the placeholder page and on a page with a dialog.
  - [x] `process.env` in `apps/portal/src` outside `lib/env.ts`, `instrumentation.ts` and tests fails `just lint`.

**S3 - CI and image.** _(after S2b)_

- _Technique:_ `ci.yml`: a `portal` area (`apps/portal/**` without Markdown) with scoped lint, test, build and smoke
  steps; a `ui` change runs the portal's build and smoke too; the `docker` filter adds `apps/portal/**`; the Playwright
  version resolved without naming marketing; `docker-build` as a matrix over `APP`. `build.yml` takes an `app` input.
  The recipes that name marketing (`check-repeat`, `docker-build`, `docker-run`) take the app.
- _Check:_ none visible.
- _Tests:_ none (configuration).
- _Acceptance criteria:_
  - [x] A PR touching only `apps/portal` runs the portal steps, not the full suite.
  - [x] `docker build --build-arg APP=portal .` builds, and `/health` answers in the container.
  - [x] The website's image and deploy are unchanged; nothing deploys.

**S4 - API client.** _(now)_

- _Technique:_ `packages/api-client` as in [_API client_](#api-client), the v0.7.0 contract for S4 and S5, then v1.0.0
  from S6 onwards; `service-token.ts`; `stub/` with the synthetic fixture module and a `stub` script that
  serves it on a local port, run beside the portal's `just dev` with the three `KNOTUM_API_*` pointing at it;
  `packageBoundaries`, its Vitest project and the `AGENTS.md` glob; the weekly drift job
  (`.github/workflows/contract.yml`, also on changes to `packages/api-client/**`) runs `sync <latest tag>` and
  `pnpm turbo run typecheck`.
- _Check:_ none visible.
- _Tests:_ contract; the client's fail-closed answers and the token outcomes ("Fail closed on the API"); the service
  token the logout's revoke uses (Session).
- _Acceptance criteria:_
  - [x] Changing one description in `contract/openapi.json` fails the freshness test (mutation probe in the PR).
  - [x] A wrong path, method or body fails the typecheck (`@ts-expect-error` type tests).
  - [x] `sync` refuses a branch name; `source.json` names the tag and the file's SHA-256; a contract synced with
        `--unreleased` (no tag) fails the contract test.
  - [x] `createKnotumApiClient` runs on `openapi-fetch`, the runtime dependency approved in Q6.

**S5 - Login and session.** _(after S2b and S4)_

- _Technique:_ `modules/auth` after [_Session_](#session): `server/session-store.ts`, `server/session.ts`
  (`requireSession`, `apiFor(session)`), `server/actions.ts` (`login`, `logout`), `server/throttle.ts` (with
  `forgive()` added to `createRateLimiter` in `@knotum/server`), `server/log.ts`; the redirect in `proxy.ts`;
  `app/login/page.tsx`; `AGENTS.md` gains one sentence under "Data protection and secrets": the portal's real API
  secret never goes into a checkout's env file (Q7). Lands as S5a (store, login, logout) and S5b (refresh,
  lifetime, throttle).
- _Check:_ `/login` against the stub: wrong password, locked account, not configured, an account without the admin
  role, success, logout, the session gone after a restart.
- _Tests:_ session, tokens, login gate, throttle, logs.
- _Acceptance criteria:_
  - [x] Every answer of the token and `/auth/me` contract maps to one outcome (logic, table).
  - [x] No cookie and a forged cookie both land on `/login`; after a login no token appears in any HTML, RSC payload
        or static asset (page layer, stub).
  - [x] The stub sees the revoke from the client that logged in.
  - [x] Mutation probes: dropping the role check, the lifetime check, the session check in a server action or the
        `forgive()` condition each fails a test.

**S6 - App shell.** _(after S5 and U3)_

- _Technique:_ `components/layout/navigation.ts` (seven entries with icon, label, route and goal; only shipped goals
  render), `AppShell` with `SideNav`, the brand block (`@knotum/ui/shell/logo` and a label), the last calendar import
  from `GET /billing/sync-status` (v1.0.0, `calendar_import.succeeded_at` only, nothing when it is null or the
  read fails), logout in the navigation footer. `/` redirects by role (AD-12).
- _Check:_ `/admin/abrechnen` and `/admin/rechnungen` (placeholders): navigation, current page, logout; at 1180 px
  and 1440 px.
- _Tests:_ the navigation model and the redirect by role (logic); the footer's sync time (logic); page: both pages
  after the login, the current page marked, logout from the footer, no CSP violation.
- _Acceptance criteria:_
  - [x] Entries of later goals are not in the DOM.

### Phase U - Components in `@knotum/ui`

Parallel to phase S, in the order U1, U2, U3, U4: each adds exports to `packages/ui/package.json` (E-17).

**U1 - Status tones.** _(now)_

- _Technique:_ the status colours of the mockups README as tokens (raw, semantic roles, `@theme`); `Tag` gains the
  tones `positive`, `caution`, `critical`, `info`, `neutral` beside its `outline`, and a `struck` variant
  ([_A3_](#a3-rechnungen)); colour tokens need no `cn` entry (`cn.ts`). Story.
- _Check:_ Storybook, the tag story with every tone.
- _Tests:_ none (token values and variants are configuration).
- _Acceptance criteria:_
  - [x] No hex value outside `tokens.css`; `just ratchet` does not rise; no second pill component.

**U2 - Checkbox and segmented chips.** _(after U1)_

- _Technique:_ `forms/checkbox` (a native input with its label, for A4's "Als gehalten abhaken"); `ChoiceChips` gains
  `variant: "segmented"` for the duration and kind controls. Stories.
- _Check:_ Storybook: both stories, keyboard and pointer.
- _Tests:_ none new (the checkbox is native; the existing choice widget tests cover the segmented variant).
- _Acceptance criteria:_
  - [x] Existing `ChoiceChips` stories and widget tests pass unchanged.

**U3 - App shell, side navigation and tabs.** _(after U2)_

- _Technique:_ `shell/app-shell` (navigation column, main, optional aside; stacked below 1024 px), `shell/side-nav`
  (brand slot, items, footer slot); `NavLink` gains `variant: "side"` (icon, label, badge slot) and `variant: "tab"`
  (label plus count; the current tab `aria-current="page"`). Stories.
- _Check:_ Storybook at 1440 px, 1180 px and 800 px.
- _Tests:_ component: the current side item and the current tab carry `aria-current="page"`.
- _Acceptance criteria:_
  - [x] The navigation is one landmark with a name; the current page is marked.

**U4 - Table, pager, meter and search.** _(after U3)_

- _Technique:_ `data/table` (a semantic table with fixed layout, column widths as props, a truncating cell, a current
  row), `data/pager` (previous, next, page links with gaps, the range text), `data/meter` (a native `<meter>` with
  label and value text), and a leading icon slot on `forms/field`'s `Input` for `type="search"`. Stories.
- _Check:_ Storybook: a long recipient truncates; the pager at page 1, a middle page and the last page; the meter.
- _Tests:_ component: the pager's links and gaps.
- _Acceptance criteria:_
  - [x] Columns keep their widths with any content.

### Phase L - A2 and the lesson dialogs

Every slice here waits for an API release carrying the `billing.md` slices it names (Q1). SF2-2, SF3-1 and SF4-3 are
merged on the API's `main`; SF5-1 to SF5-4, SF6-1, SF6-2 and SFP-1a to SFP-2b are specified but not built; the
others come with its amendment (knotum/api #326).

**L1 - Not confirmed.** _(after S6, U2 and the API release carrying SF2-4 and SF2-5; SF4-5 for the vanished mark;
SF2-8 for the held window)_

- _Technique:_ `modules/lessons`: **Amended 2026-12-17 by the maintainer** (knotum/api SF2-8): lessons nobody
  confirmed, from 30 minutes before their start, as the API holds a lesson only from then (was: ended lessons,
  `ended=true`):
  `GET /billing/lessons?holdable=true&confirmed=false` (SF2-4; `holdable` is the API's rule and clock, the site knows
  neither; every page of the read is fetched (`readAllPages`), and its `total` is the region's count): `planned`
  lessons and the `cancelled`
  ones the import made from "Abgesagt"; names from the read's `student_name`; "Gehalten" and "Ausgefallen" (`PATCH`)
  and the one click "Absage < 24 h" (`PUT /billing/lessons/{id}/cancellation`, AD-16) as server actions; the API's
  `lesson_not_started` is shown on the row. How a confirmed or open write ended shows above the list until
  "Schließen", as its row may have left (#433). **Decided 2026-12-21 by the maintainer:** the labels of the
  marks and the row errors are the ones in `content/lessons.ts`; which lessons can be confirmed is the API's rule
  (from exactly 30 minutes before the start, knotum/api#481), never the site's. **Decided 2026-12-22 by the
  maintainer:** a write from a lesson shown as not confirmed, the three outcomes and B4's "Absage speichern", reads the
  lesson first (`GET /billing/lessons/{id}`). Once somebody confirmed it, nothing is sent, the page is read again and a
  message says so; when that read fails, nothing is sent either. The same rule covers its status, its calendar mark and
  its start (as an instant), once one of them is no longer what the page showed: the import marks a lesson "Abgesagt" or
  moves it while nobody confirmed it, and gives one with a note, an own rate or another time only the mark "Im Kalender
  geändert". A row that already shows the change keeps its outcomes; a lesson that had the mark before it was cancelled
  in the calendar changes none of the three, so the row cannot tell, also once it is read again. A lesson shown as
  confirmed is changed on purpose and is not read first. Two clicks within the same moment can still overtake each
  other, as the contract has no condition for a write. Nor does the row overwrite what its own popover saves: while that
  write runs, the row sends nothing and its buttons are dimmed. A lesson whose duration is no longer the one the page
  showed, for instance after an open answer or as the import resized it, gets no "Gehalten", which would overwrite it,
  and no "Absage < 24 h" or "Absage speichern", which could bill one nobody saw (B4 compares it whatever is chosen
  there); a message says so. "Ausgefallen" sends no duration and bills nothing, so it does not compare it.
- _Check:_ `/admin/abrechnen` against the stub: rows, "Gehalten" with 45 minutes, "Ausgefallen", "Absage < 24 h", an
  imported cancellation, a vanished appointment, a lesson that starts in 20 minutes, an API error.
- _Tests:_ lesson writes, cancellation.
- _Acceptance criteria:_
  - [x] "Gehalten" sends one `PATCH` with `status` and `minutes` only; the row leaves only after the API confirmed.
  - [x] "Absage < 24 h" sends `kind` `family`, `status` `cancelled`, `billable` true and no time.
  - [x] An outdated row overwrites no decision: a lesson confirmed meanwhile, or one that cannot be read, gets no write
        (mutation probe; evidence: `modules/lessons/server/actions.test.ts`).
  - [x] An outdated row writes nothing to a lesson whose status, calendar mark or start changed meanwhile; once the page
        shows the change, the same click goes out (mutation probe; evidence: `modules/lessons/server/actions.test.ts`,
        `modules/lessons/components/not-confirmed-lessons.test.tsx`).
  - [x] "Gehalten" never overwrites a duration saved from the row's popover: nothing goes out while the popover saves,
        nor with a duration the page no longer shows (mutation probe; evidence:
        `modules/lessons/components/edit-lesson-popover.test.tsx`, `modules/lessons/server/actions.test.ts`).
  - [x] On a lesson shown as not confirmed "Absage < 24 h" and "Absage speichern" bill no duration the page did not
        show (mutation probe; evidence: `modules/lessons/server/actions.test.ts`).

**L2 - Edit a lesson.** _(after L1 and L4; the quote after the API's SF5-5)_

- _Technique:_ the popover of [_A2_](#a2-abrechnen) in `modules/lessons/components/`, opened from a row of a ready or a
  blocked block or of "Noch nicht bestätigt" (Q9); one `PATCH` with the changed fields; a lesson charged on an invoice
  opens read-only, while one on a closed credit account opens as any other, as the API refuses only a change of its
  charge; a refusal (`lesson_charged`, `prepaid_account_closed`) is shown until an input changes; on a row of a `payer_missing` block, "Neu ermitteln"
  (`resolve-payer`) as its own server action. **Decided 2026-12-21 by the maintainer:** a change of the duration alone
  keeps the lesson's frozen rate, an explicit change of the rate prices it anew; the API applies both, as the `PATCH`
  names only what changed. A change the amount depends on is saved only while the quote for exactly these inputs is on
  screen, as in A4. The quote names the lesson and, like the `PATCH`, the own rate only when it changed, so it is the
  amount the save stores, also for a frozen rate; an edit the `PATCH` would refuse is refused there with its reason.
  An open answer whose row left with the page read again shows above both lists until "Schließen", like a
  not-confirmed row's outcome, or until the lesson's next write is confirmed: from its row, the popover or B4.
  For half a second after that answer "Speichern" sends nothing, and nothing goes out again while the popover closes
  after a stored write.
- _Check:_ a ready row in A2: change start, duration and rate; cancel; Escape; a charged lesson; a not-confirmed row:
  its popover saves a new duration and the row stays in "Noch nicht bestätigt" (a `PATCH` without a status confirms
  nothing, `billing.md` decision AA), and it offers no "Neu ermitteln"; a lesson without a payer resolved, and one whose
  student still has two payers staying blocked with `payer_ambiguous`.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [x] An unchanged field is not sent; "Betrag" shows the API's value after saving and the quote's
        (`POST /billing/lessons/quote`) for an unsaved change (evidence: `modules/lessons/server/actions.test.ts`,
        `modules/lessons/components/edit-lesson-popover.test.tsx`, `e2e/edit-lesson.spec.ts`).

**L3 - Add a lesson (A4).** _(after S6, U2 and the API release carrying SF2-4 and SF5-5; SF2-8 for the held window)_

- _Technique:_ one `POST /billing/lessons`, with `status` `held` when "Als gehalten abhaken" is on. Preselect only
  for a `holdable` lesson whose start has arrived (A4). An early manual tick remains subject to the API's
  `lesson_not_started` check. Students from the CRM, the payer from
  `GET /billing/students/{id}/payer`, subjects from `GET /billing/subjects`, "Betrag" from the quote.
- _Check:_ "Termin eintragen" in A2: a past lesson ticked, a future one, a duplicate start, a refusal.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [x] A holdable lesson starts unticked before its start and ticked from its start. The manual choice wins.
  - [x] One create per click; a refusal is shown and nothing claims success (`e2e/add-lesson.spec.ts`).

**L4 - Payer blocks.** _(after S6, U1 and the API's SF5-5 and SF5-6)_

- _Technique:_ `modules/billing`: blocks from `GET /billing/billable-payers` (a `Page`, 50 a page; filter `state`),
  their rows from `GET /billing/billable-lessons` with the block's `lesson_ids` as the repeatable `lesson_id` (at most
  100 a call, `limit` set to their number; A-B19), so a block without a payer and a payer's two blocks read exactly
  their own rows, marks, sums, the header and the aside's ready part from the summary; read-only apart from the popover
  (L2). **Decided 2026-12-21 by the maintainer:** a block of route `invoice` with a deferral and a blocker stays under
  "Zurückgestellt" with the blocker shown, and no bulk creation takes it (knotum/api#461). An ambiguous payer blocks
  also where the lessons stored one (`payer_ambiguous`, knotum/api#457); the API decides both. The wording and tones
  are the ones in `content/billing.ts` and `components/payer-block.tsx`.
- _Check:_ `/admin/abrechnen` against the stub: a family with two children, a self-paying student, a BuT payer, a
  prepaid payer, a payer without a sevDesk contact, a blocked block, a lesson without a payer.
- _Tests:_ money display.
- _Acceptance criteria:_
  - [x] The fixture's block sum differs from the sum of its rows on purpose, and the screen shows the fixture's sum
        (evidence: `modules/billing/components/block-lists.test.tsx`, `e2e/payer-blocks.spec.ts`).

**L5 - Check and create.** _(after L4 and the API's preview and create, SF5-4 and SF6-1)_

- _Technique:_ the check of AD-14 as a dialog in `modules/billing/components/`, opened from a `ready` block;
  `server/actions.ts` sends the block's lesson ids as the preview listed them, with its fingerprint (AD-15); every
  outcome in [_A2_](#a2-abrechnen).
- _Check:_ against the stub: a clean draft, a blocker, `payer_changed` kept and resolved anew, `preview_outdated`,
  `failed`, `unknown`, `mixed_payers`, the API's dry run, a double click.
- _Tests:_ create invoice, money display.
- _Acceptance criteria:_
  - [x] Mutation probes: dropping a lesson id the preview listed, adding one it did not, dropping the fingerprint or
        the double-click guard each fails a test (evidence: `modules/billing/server/actions.test.ts`,
        `modules/billing/components/invoice-check.test.tsx`, `e2e/check-create.spec.ts`).
  - [x] `preview_outdated` reloads the check and sends no create (`invoice-check.test.tsx`).
  - [x] No raw `[%...%]` placeholder reaches the screen, in the check and in the dry run (`actions.test.ts`).

**L6 - Record a cancellation (B4).** _(after L1, L2 (its popover opens B4), U2 and the API's SF2-5; the suggestion after
the API's SF2-6, its M12; the reason chips after its SF2-5b, its M21)_

- _Technique:_ the dialog of [_A4 and B4_](#a4-and-b4) in `modules/lessons/components/`, opened only from the popover
  (AD-16); the preview call on every change of kind or time; the "Grund" chips for a `cancelled` status once the API's
  SF2-5b ships (A-B29); one server action to record, which reads a lesson shown as not confirmed first (L1).
- _Check:_ B4 from the popover of a block row and of a not-confirmed row: a family cancelling 21 hours before
  ("verspätet", "Berechnen" and "Kulanz"), a family cancelling in time, "Ich sage ab", "Nicht erschienen" (no time, no
  channel); after SF2-5b a no-show with "Notfall", a late family cancellation without a reason, and no chips for
  "rechtzeitig" or "Ich sage ab"; re-opening B4 on a late family cancellation with "Notfall" and adding a channel
  keeps the reason (a no-show takes no channel).
- _Tests:_ cancellation.
- _Acceptance criteria:_
  - [x] No preselection until the API's SF2-6; from then it follows the preview's `notice` and `suggest_billable`
        (the vendored contract carries SF2-6; evidence: `modules/lessons/components/record-cancellation-dialog.test.tsx`).
  - [x] Kind, status, time, channel, billing decision and, from SF2-5b, the reason sent are the ones on screen (mutation
        probe; the vendored contract carries SF2-5b's `reason`; evidence: `modules/lessons/server/actions.test.ts`,
        `record-cancellation-dialog.test.tsx`, `e2e/record-cancellation.spec.ts`).
  - [x] From "Absage speichern" until the answer no field changes and the focus stays; a refusal frees the fields with
        the values sent (mutation probe; evidence: `record-cancellation-dialog.test.tsx`).
  - [x] "Abgesagt am" is empty for a lesson that started, however long the page has been open (mutation probe; evidence:
        `modules/lessons/server/actions.test.ts`, `record-cancellation-dialog.test.tsx`).

**L7 - Defer a block.** _(after L4 and the API's SF5-6)_

- _Technique:_ `PUT`/`DELETE /billing/parties/{party_id}/deferral`: the "Zurückstellen" popover (next lesson, end of
  week, end of month, a date), "Jetzt abrechnen". A choice is offered only when its day is after today, as the API
  refuses any other (`deferral_not_after_today`); "Nächster Termin" sends the block's `until_next_lesson`, which the API
  never refuses on the day it was read, and is hidden while it is `null` (A-B20). A block without a payer offers no
  deferral. **Decided 2026-12-21 by the maintainer:** any later day may be chosen, without an upper bound; end of week
  and end of month are Berlin calendar days; a deferred block keeps showing what still blocks it.
- _Check:_ defer each way, then "Jetzt abrechnen"; a reload on another device keeps the deferral.
- _Tests:_ lesson writes (the deferral row).
- _Acceptance criteria:_
  - [x] The until-date is the API's, not the browser's (evidence: `modules/billing/server/deferral.test.ts`,
        `modules/billing/components/deferral.test.tsx`, `e2e/deferral.spec.ts`).

**L8 - Create all.** _(after L5)_

- _Technique:_ one check listing every block in state `ready` with its own preview, then one create per block in
  order (and, with `sending_enabled`, one send per invoice), the outcome per block; the button's label after AD-04.
  **Decided 2026-12-21 by the maintainer:** the run stops at the first unknown or open result and goes on past a
  refusal, a failure and a dry run; "skipped" reads differently from "unresolved"; a deferred block never takes part,
  however close its day is. The server therefore reads the ready blocks again right before each create of the run: a
  block no longer among them is skipped, and when they cannot be read the run stops.
- _Check:_ against the stub: three ready blocks and a blocked one, which is not offered; a ready block whose preview
  turns up a blocker meanwhile.
- _Tests:_ create invoice.
- _Acceptance criteria:_
  - [x] Only `ready` blocks are created, once each; a block whose preview turns up a blocker is skipped and named
        (evidence: `modules/billing/server/blocks.test.ts`, `modules/billing/model/create-all.test.ts`,
        `modules/billing/components/create-all.test.tsx`, `e2e/create-all.spec.ts`).
        The send per invoice waits for I4.

**L9 - Low credit and top-up.** _(after L5 and the API's SFP-1a to SFP-2b; hours after its SFP-2c, M20; the top-up's
upper bound after its M28)_

- _Technique:_ the "Vorkasse bald aufgebraucht" card from `GET /billing/prepaid-accounts?low_credit=true` (A-B21); the
  top-up through the same check as L5: `POST /billing/prepaid-accounts/{id}/topups/preview` without positions proposes
  the last top-up's positions (per child and subject, whole hours as `minutes`; A-B22); the check shows them with the
  total, the maintainer may change the hours per position (the preview runs again), and the create sends them. When the
  preview answers no positions (an account's first top-up), the check offers the account read's `students` (A-B27) with
  the subjects of `GET /billing/subjects` and no hours set (Q16); a child outside that list is `mixed_payers`, so the
  list and the create cannot disagree.
- _Check:_ against the stub: one family under the hint, one whose top-up is pending (it leaves the card), a top-up
  draft, a first top-up.
- _Tests:_ money display, create invoice.
- _Acceptance criteria:_
  - [ ] Balance, top-up size and, after M20, hours left and total are the API's values.

**L10 - Unassigned calendar events.** _(after S6 and the API release carrying SF4-3)_

- _Technique:_ a region above "Noch nicht bestätigt" from `GET /billing/calendar/events`: assign (student, subject,
  minutes, optional alias) or dismiss (SF4-2, SF4-3; the calendar routes stay under `/billing`, and the scheduling
  domain keeps no unassigned list); an occurrence whose reason is `tentative` (`calendar-week.md` CW-1) gets its own
  label in `content/`. The minutes field starts at the occurrence's `minutes` and stays empty when it is null; a row
  with a lesson names its `student_name` (SF4-6); the site computes neither. **Decided 2026-12-21 by the maintainer:**
  the labels, actions and messages are the ones in `content/calendar-events.ts`. A started lesson whose appointment
  vanished stays listed until "Gesehen", also after the lesson was edited, confirmed or cancelled (knotum/api#452). A
  lesson whose cancellation was taken back while Outlook kept the category is flagged by the next import (`changed` and
  `cancelled`: "Abgesagt", knotum/api#454) and stays listed until "Gesehen"; `cancelled` is already true from taking it
  back until that import. The API keeps both flags; the site shows them and infers none. A refusal
  that says the row was stale stays in the region's status line after the row left.
- _Check:_ against the stub: an unmatched name, a changed and a vanished occurrence, one still "Abgesagt" after its
  lesson's cancellation was taken back.
- _Tests:_ lesson writes.
- _Acceptance criteria:_
  - [x] An assigned event appears under "Noch nicht bestätigt" after the API answers
        (`e2e/calendar-events.spec.ts`, [portal CI](https://github.com/knotum/site/actions/runs/52170283397)).
  - [x] From "Termin anlegen" until the answer no field changes and the focus stays; a refusal frees the fields with the
        values sent (evidence: `modules/calendar/components/event-row.test.tsx`).

**L11 - Manual and prepaid blocks.** _(after L4; the API's SFP-1b and the block's `prepaid_account_id` (SF5-6 or
SFP-1a, whichever lands second) for prepaid, its SF6-9 (M19) for BuT)_

- _Technique:_ per Q12: "Manuell abgerechnet" on a BuT block records the hand-written invoice by its sevDesk number
  (`POST /billing/invoices/manual` with the block's lesson ids); "Mit Vorkasse verrechnen" on a prepaid block calls
  `POST /billing/prepaid-accounts/{id}/settle` (the block's `prepaid_account_id`), which charges every open lesson in
  the account's window and may leave a negative balance. **Decided 2026-12-21 by the maintainer:** a warning before
  every settle says that the balance may go negative; a block is either billed by hand or settled from an open credit
  account, never both, which is the API's rule (its route on the block).
- _Check:_ against the stub: a BuT block, a sevDesk number the API refuses (`sevdesk_invoice_not_recordable`), a prepaid
  block with enough and with too little credit.
- _Tests:_ recordings (the manual invoice sends exactly the shown lessons; settle sends the account only).
- _Acceptance criteria:_
  - [ ] After the API's answer the block leaves "Bereit"; nothing is computed on the site. Done for the prepaid part
        (evidence: `modules/billing/server/actions.test.ts`, `modules/billing/server/settle.test.ts`,
        `modules/billing/components/settle.test.tsx`, `e2e/settle.spec.ts`); the BuT part
        waits for the API's SF6-9 (M19), as the vendored contract has no `POST /billing/invoices/manual` yet.

**L12 - Subjects and their sevDesk parts.** _(after S6 and the API release carrying SF5-7, knotum/api#511; AD-22)_

- _Technique:_ `modules/subjects/` on `/admin/faecher`: every CRM subject by title from `GET /billing/subject-parts`, the
  parts' names and the choice from `GET /billing/sevdesk-parts`, which the API reads from sevDesk on each request (the
  client's default timeout, so a slow sevDesk does not hold the page; a failed read is logged). When only the parts cannot be read, the subjects still show, the linked ones by their part's number, and
  nothing can be linked. "Verknüpfen" and "Ändern" call `PUT /billing/subject-parts/{id}` with the part chosen and the one
  on the page (`expected_part_id`); an open form closes once the page shows another link. No part is preselected or
  suggested by name. "Trennen" calls the `DELETE` after a confirmation. A `502` with `sevdesk_unavailable` or
  `sevdesk_refused` is a refusal, not an open outcome: the API reads sevDesk before it stores.
- Creating and deleting a subject need `crm:write`, which the portal's login neither asks for nor holds (G1); renaming one
  would leave its lessons without a part until the API knows aliases (knotum/api#439). Both stay outside the portal.
- _Check:_ against the stub: "Latein" has no part; link it, find it in "Termin eintragen", unlink it.
- _Tests:_ subject links.
- _Acceptance criteria:_
  - [x] A subject without a part is listed and marked; linked, it is offered for a lesson without a restart
        (evidence: `e2e/subjects.spec.ts`, `modules/subjects/server/subjects.test.ts`).
  - [x] A link changed meanwhile, a part sevDesk no longer lists and a failed read are refused, say why and leave the
        old link (evidence: `modules/subjects/server/subjects.test.ts`).
  - [x] A linked part missing from sevDesk's list is marked; unreadable parts are not taken for missing ones (evidence:
        `modules/subjects/components/subject-list.test.tsx`).
  - [ ] The contract comes from the API release that carries SF5-7.

### Phase I - Invoices (A3)

**I1 - List.** _(after S6, U1, U3, U4 and the API's SF6-3 and SF6-4, which wait for its SF-PAY and so for its Q19)_

- _Technique:_ `modules/invoices`: tabs, search, table, pager from search params; counts and the header from
  `GET /billing/invoices/summary`; the A2 aside's open-invoices box from the summary and the first items of the view
  `overdue`. **Decided 2026-12-21 by the maintainer:** the box shows what is still open on an invoice (`open_cents`),
  the list the invoice's amount. An overpaid invoice is the API's `needs_check`: it has no open sum and never lowers the
  summary's.
- _Check:_ `/admin/rechnungen` against the stub: each tab, a search without hits, page 2 of 7, a long recipient; the
  box in A2.
- _Tests:_ money display.
- _Acceptance criteria:_
  - [x] A filter or search change lands on page 1; 50 rows per page (evidence:
        `modules/invoices/components/invoice-list.test.tsx`, `modules/invoices/server/invoices.test.ts`,
        `e2e/invoices.spec.ts`).

**I2 - Detail.** _(after I1; the top-up usage after the API's SFP-1c, the dunning level after SF6-6, the PDF after
SF6-7)_

- _Technique:_ the aside: header, amount box, part payment, drift, top-up usage (`Meter`), positions, history, "PDF"
  (`rechnung.pdf/route.ts`, through `SmartLink`) and "In sevDesk öffnen". **Decided 2026-12-21 by the maintainer:** a
  negative balance shows as the API's exact euros and without hours; the rest after a part payment, an overpayment and
  an invoice missing in sevDesk are shown. The API sends an overpaid invoice as `needs_check` without an open sum and a
  negative balance without `hours_left`, so the first shows its sum and what was paid.
- _Check:_ a draft, an open, an overdue with a dunning level, a part-paid, a prepaid, a cancelled and an `unknown`
  invoice.
- _Tests:_ money display.
- _Acceptance criteria:_
  - [x] A click anywhere on a row opens its invoice as its number does (evidence:
        `modules/invoices/components/invoice-list.test.tsx`, `e2e/invoices.spec.ts`).
  - [ ] A draft shows no number; the PDF route checks the session itself. (The first half holds, also for a number
        sevDesk gave the draft: `modules/invoices/server/invoices.test.ts`, `e2e/invoices.spec.ts`. The PDF route and the dunning level wait for the API's SF6-7 and SF6-6.)

**I3 - Recordings.** _(after I2 and the API's SF6-2; "Betrag übernehmen" after SFP-2b)_

- _Technique:_ "Aktualisieren", "Entwurf verworfen", "Storno eintragen", "Abgleichen" (an invoice in `pending` or
  `unknown`; its answer shows the candidates the API reports) and
  "Betrag übernehmen" as server actions; a confirmation before each recording. **Decided 2026-12-21 by the
  maintainer:** the refresh asks first as well; an invoice missing in sevDesk is settled only by an explicit step, a
  draft by "Entwurf verworfen", while the contract has no operation for an issued one yet. **Decided 2026-12-22 by the
  maintainer:** once the API answers that the invoice is cancelled, discarded or, after "Abgleichen", failed, the
  outcome adds "Die Termine sind wieder offen."; a top-up has no lessons, so its outcome says what becomes of the credit.
  An open or a refused recording says neither.
- _Check:_ each recording against the stub, also the refusal `invoice_state` and a young pending row.
- _Tests:_ recordings.
- _Acceptance criteria:_
  - [x] A refused recording changes nothing; `invoice_state` reads the page again (evidence: `modules/invoices/server/actions.test.ts`,
        `modules/invoices/components/invoice-recordings.test.tsx`, `e2e/invoices.spec.ts`).
  - [x] That the lessons are open again shows only for a state the API answered (evidence:
        `modules/invoices/server/actions.test.ts`, `invoice-recordings.test.tsx`).

**I4 - Sending.** _(after I3 and L5; the API's SF6-8 and its M13 and M22)_

- _Technique:_ "Senden" on a draft in A3 and the send after a create in the check (L5, L8), both only while the API
  reports `sending_enabled`; "Abgleichen" on a draft whose send is `pending` or `unknown` (reconcile, from SF6-8);
  `invoice_sending_off`, `no_invoice_recipient` (per the API's M13) and, per its M22, a refusal for drift
  (`invoice_state`) are shown. Resend and reminder stay in sevDesk (Q13).
- _Check:_ against the stub, with sending on and off: a draft sent, a failed send sent again, a pending send reconciled,
  a payer without a recipient (the warning in the check while sending is on, the `409` after the create).
- _Tests:_ create invoice (the send), recordings.
- _Acceptance criteria:_
  - [ ] One send per click; with `sending_enabled` false nothing sends.

### Phase G - Go-live

**G1 - Hosting.** _(after S3, S5 and S6, API A-U3 and A-U5 in v1.0.0, and the shared workflow for Q5)_

- _Technique:_ one release updates both annotated image lines. Each app compares its deployed version with
  the new release and independently builds and deploys when affected. The website uses `compose.yml` in the
  `marketing` GitHub environment and the portal uses `compose.portal.yml` in `portal`. Both environments
  allow deployments only from `main` and have no required reviewers. The
  [release checklist](../../README.md#before-the-first-portal-release) covers the two raw Dokploy projects,
  their secrets, protected environments, registry access, hosts and dry runs.
- _Maintainer settings:_ use the existing API operator with `auth:clients:manage` to check
  `GET /api/v1/auth/clients/knotum-portal`. If missing, create the client via `POST /api/v1/auth/clients`.
  Grant `auth:users:login` in application mode and `account:self crm:read billing:read billing:write` in delegated
  mode via `POST /api/v1/auth/clients/knotum-portal/scopes`. Keep client management with the operator.
  Issue the portal secret with `expires_at` via `POST /api/v1/auth/clients/knotum-portal/secrets` and store it
  only in the portal Compose project (Q7). Skip `bootstrap-client` here because it would also create a secret
  without an expiry for a new client. Verify existing grants and expiry before rotating a working secret.
  The account uses the provider's published login address (Q3) and needs the admin role, `billing:read`,
  `billing:write` and `crm:read`. Confirm the contract rule in the API's `AGENTS.md` and `release-flow.md` (Q17).
  The maintainer merges the release PR to start deployment and handles manual recovery.
- _Check:_ the maintainer verifies the website and portal health versions, login and logout through Cloudflare,
  headers, and refusal of direct origin access. A portal-only change must leave the website running undisturbed.
- _Tests:_ release selection, recovery and invalid targets in the [test contract](../testing.md#release-selection).
- _Acceptance criteria:_
  - [x] The PR lists every setting and no secret is committed.
  - [x] Each app has a separate Compose file, environment, deployment queue and health check.
  - [ ] The maintainer verifies the live hosts after the first portal release.

**G2 - Parallel month.** _(after G1, L1, L2, L3, L5, L6, L7, L8, L9, L11's prepaid part, I3, L10, and the API's
SF2-4, SF4-4, SF4-5 and `calendar-week.md`'s CW-1)_

- _Technique:_ none: the maintainer runs a month in parallel to the time tracker; each difference is a `fix:` PR with
  its regression test. Afterwards the time tracker is switched off; the API's switch of AD-04 is turned only once TOTP
  for the admin role is live (Q3, the API's M25). The month waits for the import job (SF4-4) and for CW-1, without which
  a tentative appointment becomes a planned lesson, a difference the month would count; it does not wait for the
  scheduled invoice refresh (SF6-5), as "Aktualisieren" covers it, nor for L11's BuT part (the API's P1 slice SF6-9), as
  BuT stays billed by hand.
- _Check:_ the month's invoices in sevDesk against today's.
- _Tests:_ one regression test per difference.
- _Acceptance criteria:_
  - [ ] The maintainer records the month as done; this spec's status becomes Implemented.

## Test contract

The admin's rows in `docs/testing.md` (S1 adds them). The money and session rows get mutation probes.

| Contract       | What a user relies on, or what costs money, rights or data when wrong                                                                                                                                                                                                                             | Layer                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Session        | No page, route handler or action answers without a valid session; a forged or expired cookie lands on `/login`; logout ends the session and revokes it with the login's client                                                                                                                    | page (forged cookie, logout); logic (store, lifetime, refresh)                                                   |
| Tokens         | No token or secret reaches the browser                                                                                                                                                                                                                                                            | page: scan of HTML, RSC payloads and static assets                                                               |
| Login gate     | Only role `admin` with the billing scopes gets a session; a login of another role looks like a wrong password and is revoked                                                                                                                                                                      | logic                                                                                                            |
| Throttle       | Per client key, counted at the start, forgiven only when the password was never checked                                                                                                                                                                                                           | logic                                                                                                            |
| Contract       | The generated schema matches the vendored contract; a wrong path, method or body fails the typecheck                                                                                                                                                                                              | logic, typecheck                                                                                                 |
| Money display  | Every amount, sum and count is the API's value, formatted; nothing is added up                                                                                                                                                                                                                    | component (the fixture's sums differ from their rows); logic (formatters)                                        |
| Invoice list   | Each tab reads the API's view and a search its `q`, 50 a page; a tab or a search opens the first page, a page keeps both; a row opens by click; a page past the last shows the last; every amount, sum, count and state is the API's; a code without a label shows the generic mark and is logged | logic (reads, codes), component (links, labels), page (tabs, search, paging and A2's box against the stub)       |
| Invoice detail | The aside shows the invoice's number (none for a draft), state, amounts, part payment, positions, history and a top-up's use as the API sent them, sevDesk's sum while the API marks a difference; an unknown id is its not-found state; a failed read leaves the list; no session, no read       | logic (read, codes, use), component (amounts), page (refused session; each state of I2's check against the stub) |
| Create invoice | The block's previewed lessons with the preview's fingerprint; an outdated preview never creates; one create per click; a send only while the API reports sending on; every outcome visible; no raw sevDesk placeholder                                                                            | logic (action), component (check)                                                                                |
| Lesson writes  | Each action sends only changed fields once. Show refusals. Check status, lesson and changes before claiming success. No row bills or overwrites an unseen decision, duration, mark or start                                                                                                       | logic, component                                                                                                 |
| Cancellation   | Kind, status, time, channel, the billing decision and the reason reach the API as chosen; the suggestion is the API's                                                                                                                                                                             | logic                                                                                                            |
| Recordings     | Refresh, discard, cancellation, reconcile, settle, manual invoice and accepted amount send one call. A3 offers actions only in the listed states and asks for confirmation. Verify the invoice id and resulting state. Refusals leave it intact                                                   | logic (action, offer), component (confirmation, answer), page (I3's check against the stub)                      |
| Subject links  | A subject without a part is listed and marked, never linked by a guess; a link sends the part chosen and the one seen once; a refusal or an open outcome says so and leaves the link; a part gone from sevDesk is marked                                                                          | logic (action, read), component (marks, form, confirmation), page (link, offered for a lesson, unlink)           |
| Headers        | Every portal response is `noindex`, not frameable and carries the CSP                                                                                                                                                                                                                             | page (smoke)                                                                                                     |
| Logs           | One line per login attempt and write, ids only                                                                                                                                                                                                                                                    | logic                                                                                                            |

## Timeline / phasing

```text
S1;  S2a -> S2b -> S3;  S4;  U1 -> U2 -> U3 -> U4
S2b + S4 -> S5;  S5 + U3 -> S6
API slices ship in releases (Q1):
S6 + U2 + API SF2-4, SF2-5 (+ SF4-5) -> L1;  S6 + U2 + API SF2-4, SF5-5 -> L3;  S6 + API SF4-3 -> L10
S6 + U1 + API SF5-5, SF5-6 -> L4;  L1 + L4 -> L2;  L4 + API SF5-4, SF6-1 -> L5 -> L8
L5 + API SFP-1a..SFP-2b (+ SFP-2c, M20; M28) -> L9
L1 + L2 + API SF2-5 (+ SF2-6, M12; SF2-5b, M21) -> L6;  L4 + API SF5-6 -> L7
L4 + API SFP-1b, SF5-6 (+ SF6-9, M19) -> L11;  S6 + API SF5-7 -> L12
S6 + U1 + U3 + U4 + API SF6-3, SF6-4 -> I1 -> I2 (SFP-1c, SF6-6, SF6-7) -> I3 (API SF6-2; SFP-2b)
  -> I4 (+ L5; API SF6-8, M13, M22)
S3 + S5 + S6 + Q5's deploy + API A-U3, A-U5 -> G1;  G1 + all flows + API SF2-4, SF4-4, SF4-5, CW-1 -> G2
```

Shared files: `AGENTS.md` (S1, S2a, S2b, S4, S5), the Vitest projects and `turbo.json` (S1, S4, S5), `ci.yml` and
`justfile` (S2b, S3), `packages/ui/package.json` (U1 to U4), `tokens.css` (U1), `primitives/link.tsx` (U3),
`packages/ui/src/forms/choice-chips` (U2), `content/` of the portal (every screen slice), `modules/lessons/components/`
(L1, L2, L3, L6), and `apps/marketing/src/modules/booking/**` (S1 here, F1 of
[`registration-form.md`](registration-form.md)). The API's slices named above come from `billing.md` and its
amendment of 2026-12-09 (draft, knotum/api #326); `calendar-week.md` (#327) and `calendar-series.md` (#328) bring goals
2 and 3 under `/api/v1/scheduling`, and goal 1 uses none of their routes. A screen slice syncs the contract from the
API release that ships its operation.

## Open questions

### Decided by the maintainer

1. **An API release before the billing slices (L1, L3, L10, G1).** **Decided 2026-12-12:** as proposed: the knotum API
   is released once SF2-4 and SF2-5 are merged (L1 starts on them), then with each further group of the slices goal 1
   needs. Reason: the admin vendors its contract only from a release tag. **Amended 2026-12-15 by the maintainer:** until that
   release, a screen slice may start as a draft on a contract from an API PR branch (AD-09); it merges on a release.
2. **Session store (S5, G1).** **Decided 2026-12-12:** as proposed: process memory, one replica; a deploy or restart
   logs the maintainer out, and the API sessions left behind expire on their own; 24 hours idle end a session, never
   later than the API's refresh lifetime. Reason: no new service and no database in Next, and a login a day costs less
   than a store to run.
3. **Second factor and lockout (G1).** **Decided 2026-12-12:** the admin account logs in with the provider's published
   e-mail address (the Impressum's), and the maintainer accepts that anyone who knows it can lock the account for up to
   15 minutes; the API's lockout stays as it is (A-U7). Goal 1 goes live with password, per-IP throttle and the API's
   lockout. TOTP for the admin role, with codes from an authenticator in the maintainer's password manager, comes
   later, and turning invoice sending on waits for it (the API's M25 as proposed, AD-04). Reason: a lockout costs at
   most 15 minutes of waiting and shows no data, while a send reaches families and cannot be undone. Proposed had been:
   an address published nowhere.
4. **Host (G1).** **Decided 2026-12-12:** the admin is the first area of one app, `apps/portal` (`@knotum/portal`,
   image `ghcr.io/knotum/site-portal`), on `lernen.leonweimann.de`, behind Cloudflare with authenticated origin pulls;
   the maintainer sets up the portal's Dokploy Compose project. The student portal comes later into the same app, with the same
   login, by the account's API roles: what `/` shows depends on the account. Rejected: the website's host (a shared
   origin with the website's Umami and Cal.com embed, path routing in the proxy, a per-path CSP). This spec's own
   reversible decision: the admin screens get the prefix `/admin`, `/` redirects by role, and the student area gets its
   own prefix when it comes (AD-07, AD-12). Reason: its own image, container, host, cookie scope and CSP keep the
   website untouched, and one login serves both areas. Proposed had been: an admin-only app on a subdomain of its own.
5. **Image and release (S3, G1).** **Decided 2026-12-12** and **amended 2026-12-28 by the maintainer.**
   Keep one version, tag, changelog and release PR. Build and deploy each affected app independently, with
   separate images, Dokploy projects, environments, variables, health checks and manual recovery. Compare each
   app with its own live tag, so a failed deployment or rollback does not lose a change. Shared runtime inputs
   select both apps. The first release starts the portal. This supersedes redeploying both on every release
   and avoids a website-only change ending the portal's in-memory sessions (Q2).
6. **Runtime dependency `openapi-fetch` (S4).** **Decided 2026-12-12:** as proposed: yes, `createKnotumApiClient` runs
   on `openapi-fetch`. Reason: it comes from the generator's authors, is small and types paths and bodies.
7. **Agents and the API secret (S5).** **Decided 2026-12-12:** no guard rule. The portal's real client secret lives
   only in its Dokploy Compose project, never in an env file of a checkout; dev, e2e and smoke run against the stub, and
   `.env.example` names the variables. S5 adds one sentence to `AGENTS.md`: the portal's real API secret never goes
   into a checkout's env file. Reason: a secret no checkout holds cannot reach an agent's command, so no guard needs to
   stop one (AD-20). Proposed had been: the guard requires `KNOTUM_API_CLIENT_SECRET=` as it does `CAL_API_KEY=`.
8. **Leaving a lesson out of an invoice (L5, AD-15).** **Decided 2026-12-12:** no checkbox per row. Whether a lesson
   is billable is decided when it is ticked (held, a no-show, a cancellation billed or with "Kulanz"); an invoice takes
   every lesson of a ready block as the preview lists them, and deferral works per block (L7). The roadmap's "picks the
   lessons and defers the rest" is met by the ticks and the block's deferral. Reason: the tick already decides each
   lesson, so the check needs no second choice and the block's button keeps the API's sum. Proposed had been: a
   checkbox per row, all ticked by default.
9. **Where B4 opens in goal 1 (L6).** **Decided 2026-12-12:** no "Absage eintragen" button in A2's header; in goal 1 B4
   opens only from the popover of a lesson A2 lists. Cancellations of upcoming lessons come with scheduling (B1, goal
   2), as the mockups plan; until then the maintainer handles an early cancellation by hand. A row of "Noch nicht
   bestätigt" opens the popover too, so a no-show or a cancellation with "Kulanz" is recorded through B4 straight from a
   lesson nobody confirmed yet, which the cancellation route confirms (asked after the decisions were recorded, same
   day). Reason: goal 1 lists only ended lessons, and B1 is where the mockups show upcoming ones. Proposed had been: a
   header button that picks an upcoming lesson or an ended one nobody confirmed.
10. **The 24-hour suggestion (L6).** **Decided 2026-12-12:** as proposed, the API's M12: its preview and read carry
    `notice` (`late` below 1440 minutes, `in_time` from there) and `suggest_billable`; B4 preselects "verspätet" or
    "rechtzeitig" and the "Abrechnung" from them, and the maintainer decides. Until the API ships it (SF2-6), B4 shows
    only `minutes_before` and preselects nothing: the maintainer picks "verspätet" or "rechtzeitig", which the API
    needs as the status. Reason: the site computes nothing (AD-03), and the status decides the money and whether
    Outlook gets "Abgesagt".
11. **"Grund" in B4 (L6).** **Decided 2026-12-12:** B4 shows the mockup's reason chips without "krank": "Notfall",
    "Schule", "Sonstiges", one optional choice, stored with the cancellation; no free-text note field in B4, as the
    lesson's note stays in the popover. Illness is recorded as "Notfall" or "Sonstiges", so no health data is stored.
    The API took A-B29 into its M21: a reason only with status `cancelled` (a late family cancellation or a no-show), in
    its slice SF2-5b, pending its M21 until the maintainer confirms it in the API's session; L6 builds the chips after
    that, and before it B4 shows none. Reason: the maintainer's ruling after the Art. 9 GDPR point was raised: the
    mockup's reason stays, without "krank", which would be health data, usually about a minor. Proposed had been: no
    chips.
12. **BuT and prepaid blocks (L11).** **Decided 2026-12-12:** as proposed, as the API's M19 for BuT: `billing.md`
    decision V stays; "Manuell abgerechnet" records the hand-written invoice by its sevDesk number
    (`POST /billing/invoices/manual`, SF6-9), and "Mit Vorkasse verrechnen" settles a prepaid block
    (`POST /billing/prepaid-accounts/{id}/settle`, SFP-1b: every open lesson in the account's window). Reason: an
    authority invoice through sevDesk is a `billing.md` change no roadmap deviation names.
13. **Resend, reminder and cancel from A3 (I4).** **Decided 2026-12-12:** as proposed, as the API's M14 to M16: a
    Storno is made in sevDesk and recorded in the admin (`mark-cancelled`); reminders stay in sevDesk, and the API reads
    their level (SF6-6); resend is not in v1, and A3 offers "In sevDesk öffnen". I4 sends drafts only. Reason:
    `billing.md` decides sending (decision B as amended, SF6-8) and keeps "Cancelling and dunning from the knotum API" a
    non-goal.
14. **Unassigned calendar events in A2 (L10).** **Decided 2026-12-12:** as proposed: yes, a region above "Noch nicht
    bestätigt" (L10); no "Kalender abgleichen", as the API imports every 15 minutes from 28 days back to 63 ahead
    (SF4-4) and G2 waits for that job. Reason: an unmatched appointment is a lesson missing from billing, and no mockup
    places unassigned or changed occurrences.
15. **The payment page's spec.** **Decided 2026-12-12:** as proposed: `payment-page.md` is paused; P1 is rebuilt on
    `@knotum/api-client` after S4, with the scope `billing:payment:read` (`billing.md` decision X, api#256, not on
    `main`); #299 and #300 are discarded with the portal stack. Its status line says so. Reason: a spec on `main` still
    points at a client that will not exist.
16. **What goal 1 leaves out of the mockups, and adds (A2, A3).** **Decided 2026-12-12:** as proposed: goal 1 accepts
    every gap and addition below. Left out, after the API's answers: the date a credit lasts until (its P2) and hours of
    credit until its M20; invoices from before the cut-over in A3 (its M18: they stay in sevDesk); a contact line in
    A3's detail; history entries beyond what it stores (no reminders before SF6-6, no "replaced by" number, no payment
    channel such as "PayPal" and no day of a part payment); the hours of any top-up but the current one in A3's detail,
    and the top-up size in hours on A2's "Neue Vorkasse-Rechnung" button (the API holds it in cents). Added: "Abgesagt"
    on a not-confirmed row the import made from the calendar, with the same actions as any other (the one click,
    "Ausgefallen", "Gehalten", the popover); a mark for a vanished or changed appointment there; discarded drafts under
    "Storniert", as the API's view holds them; "BuT" for a hand-written invoice (kind `manual`, L11); "Neu ermitteln" in
    the popover of a billable lesson without a stored payer (`resolve-payer`), the action goal 1 has for such a block
    (A-B20; changing the lesson's day or student also resolves afresh); the hours of a top-up changed in its check, and
    before an account's first top-up chosen per child and subject (L9, A-B27); the popover on a row of "Noch nicht
    bestätigt" (Q9). Reason: AD-06 makes the mockups binding, so each gap and addition is the maintainer's to accept.
17. **The API's contract once the admin is live (G1).** **Decided 2026-12-12:** as proposed: from the admin's first
    production release, a renamed or removed operation or field in the knotum API needs `!` in its PR title and a
    knotum Site PR in the same release window; no release asset is required. The rule goes into the API's `AGENTS.md`
    and `release-flow.md`, which only the maintainer changes for both repositories (A-U6, G1). Reason: the admin
    vendors `openapi.json` from release tags, and such a change breaks it at the next sync.

### For the knotum API

Asked of the knotum API's session on 2026-12-09; its answers arrived on 2026-12-10 in its draft stack: the `billing.md`
amendment (knotum/api #326, table "knotum Site's asks"), `calendar-week.md` (#327) and `calendar-series.md` (#328) for
goals 2 and 3, and `registration.md` (#329) for the registration form. The follow-up asks A-B19 to A-B25 and a third
round (A-B26, the rest of A-B9 and the registration form's A-R12) were answered the same day (#326 at 821a3aa).
`user-authentication.md` is unchanged: A-U4 is answered through `billing.md`'s M25; A-U3 and A-U5 shipped in API v1.0.0.
A-U2, A-U6 and A-U7 it leaves to this spec, and the maintainer decided A-U6
and A-U7 on 2026-12-12 (Q17, Q3). The maintainer's Q10, Q13, Q12 and Q3 answer the API's M12, M14 to M16, M19 and M25 as
proposed, and Q11 amends its M21; the knotum API keeps them pending until the maintainer confirms them in its session
(listed on knotum/api#329). The body of this spec follows the answers, with an **Amended** line where one differs from
the ask. A-B27 and A-B28, from the review of the last round, were answered the same day (#326 at 71a7e0f). A-B29, from
the maintainer's answer to Q11 on 2026-12-12, was answered the same day (#326 at 773f839).

`billing.md` (knotum/api #326):

- **A-B1 Open lessons per payer (L4).** Adopted with changes: `GET /billable-lessons` with route, prices and
  `payer_name` (filter `payer_id`), `GET /billable-payers` (one block per payer and route, `state` `ready`,
  `deferred` or `blocked`, a missing sevDesk contact and manual billing as blockers) and its summary (SF5-5, SF5-6).
  Declined: a contact person per block.
- **A-B2 Lesson list (L1, L2).** Adopted: payer, end, planned start and minutes, `calendar_state`, `confirmed_at` and
  `student_name` (SF2-4), amount, rate and the active charge (SF5-5); filters `ended`, `confirmed`, `payer_id`,
  `billable`.
- **A-B3 "Not confirmed" (L1).** Adopted (decision AA): ended without `confirmed_at`, past `planned` and imported
  `cancelled` lessons alike. **Amended 2026-12-17 by the maintainer** (knotum/api SF2-8): a lesson is held only from
  30 minutes before its start (`lesson_not_started` before), and L1 lists the lessons without `confirmed_at` from then
  (`holdable=true&confirmed=false`). **Amended:** A2, L1, L3, _Error codes_.
- **A-B4 Cancellation details (L6).** Adopted with changes: `PUT /lessons/{id}/cancellation` with `kind`,
  `cancelled_at`, `channel`, `status` and `billable`, whose combinations the kind fixes; the preview answers
  `minutes_before` instead of `hours_before`, and the amount; `notice` and `suggest_billable` wait for M12 (SF2-5,
  SF2-6). **Amended:** B4, AD-16, L6, Q10.
- **A-B5 Quote (L2, L3).** Adopted: `POST /lessons/quote` (SF5-5).
- **A-B6 Create and tick (L3).** Adopted: `status` `held` on `POST /lessons` (SF2-4). **Amended:** A4 has no half
  state.
- **A-B7 Billable subjects (L3).** Adopted: `GET /subjects` (SF5-5).
- **A-B8 Deferral (L7).** Adopted with changes: `PUT`/`DELETE /parties/{party_id}/deferral` (SF5-6); `until` must be
  after today. **Amended:** L7.
- **A-B9 BuT lessons (L11).** Pending the API's M19: `POST /invoices/manual` by sevDesk number (SF6-9, P1). **Amended:**
  L11, Q12. Its refusal (pending M19): `422 sevdesk_invoice_not_recordable` for a number that is not one issued invoice
  of the payer's linked contact, is already recorded, or whose net sum differs from the lessons' charges. **Amended:**
  L11, _Error codes_.
- **A-B10 Sending (AD-04, I4).** Adopted with changes: `POST /invoices/{id}/send` behind `BILLING__SEND_INVOICES`,
  readable as `sending_enabled` on the invoice summary (SF6-8, pending SP-SD2, M13 and M22; turning it on waits for
  M25); resend and reminder stay in sevDesk (M15, M16), Storno is M14. **Amended:** AD-04, I4, Q13. From the
  registration form's A-R12, M13 (pending) names the recipient: the payer's one e-mail labelled `invoices`, else its
  only e-mail; without one a send is `409 no_invoice_recipient`, and while sending is on the preview warns with that
  code. **Amended:** the check, I4, _Error codes_.
- **A-B11 Invoice list (I1).** Adopted with changes: the fields asked plus `needs_check` and `sevdesk_missing`; a
  `view` filter, `q` without students; newest first, no urgency sort (the views `overdue` and `attention` hold the
  urgent ones); a summary (SF6-3, SF6-4). **Amended:** A3's tabs and search, the A2 box.
- **A-B12 Invoice detail (I2).** Adopted with changes: positions and the stored history, no event log and no
  successor link (P2); the candidates in reconcile's answer; a top-up's usage through the account's statement
  (SFP-1c); the PDF waits for M24 (SF6-7). **Amended:** A3's detail.
- **A-B14 Sync time and schedules (S6, G2).** Adopted with changes: `GET /sync-status` per source (SF4-4); the import
  runs as a job under ADR 0011 as it stands (decision AE); the scheduled refresh gets a new ADR for sevDesk reads only
  (SF6-5, pending M17). `calendar-categories.md` needs no change for it.
- **A-B15 "Abgesagt" in Outlook (L6).** Answered in `billing.md`, not `calendar-categories.md`: billing's own job sets
  it for a recorded `cancelled` (decision AD, SF2-7; live after SP-CAL2 and M27); other cancellations write nothing.
  **Amended:** B4; L6 no longer waits for it.
- **A-B16 Credit in hours (L9).** Pending the API's M20 (SFP-2c): hours left and total; "lasts until" is its P2 (Q16).
- **A-B17 Pointers.** Adopted: `billing.md` names this spec and rewrites the hosting non-goal (knotum Site hosts the
  admin). See A-B25.
- **A-B18 Names (L1, L4).** Adopted: `payer_name` and `student_name` in the billing reads (decision AI).
- **A-B19 Rows of a block without a payer (L4).** Adopted: `GET /billable-lessons` takes a repeatable `lesson_id` (at
  most 100; more is a `422` of the request model), with `limit` set to the number of ids (SF5-5). **Amended:** L4.
- **A-B20 Deferral edge cases (L7).** Adapted: a block without a payer cannot be deferred; it stays `blocked` until
  `resolve-payer` stores its payer. A block carries `until_next_lesson` (the next lesson's Berlin day, at the earliest
  tomorrow; `null` without a next lesson or a payer), which a `PUT` on the day it was read never refuses (SF5-6).
  **Amended:** A2, L7.
- **A-B21 Credit accounts for the admin (L9, L11).** Adopted: `GET /prepaid-accounts` (a `Page`, newest `opened_on`
  first) and its detail with `id`, `payer_id`, `payer_name`, `opened_on`, `closed_on`, `default_topup_cents`, `note`,
  `balance_cents` (SFP-1a), `topup_pending` and `low_credit` (SFP-2b); filters `payer_id` and `low_credit`;
  `prepaid_account_id` on a `prepaid` block (SF5-6 or SFP-1a, whichever lands second). **Amended:** A2, L9, L11.
- **A-B22 Top-up preview in hours (L9).** Adapted: `positions` per child and subject with `minutes` in whole hours
  (`subject` a label of `GET /subjects`; the same pair twice is a `422`); without positions the preview proposes the
  last top-up's at today's rates, and none with a total of 0 before the first; the create always needs positions;
  `topup_amount_out_of_range` below 1 cent or off the hour, an upper bound pending its M28 (SFP-2a). **Amended:** L9,
  Q16.
- **A-B23 A top-up whose sevDesk amount changed (I3).** Adopted: `sevdesk_amount_differs` on the invoice item and detail
  (SFP-2b); `accept-sevdesk-amount` reads sevDesk first (up to three requests, each bounded per phase by the transport's
  30 s), then writes in one short transaction; a failure is `502 sevdesk_unavailable` or `sevdesk_refused` with nothing
  changed, never unknown. **Amended:** the timeouts, A3, I3.
- **A-B24 The `attention` view (A2, A3).** Adopted: `pending`, `unknown`, `needs_check`; `drift` or `sevdesk_missing` on
  a `created` or `issued` invoice; a draft whose `send_state` is `pending`, `unknown` or `failed`; from SFP-2b an issued
  top-up with `sevdesk_amount_differs`; a final `failed` only under `all`. **Amended:** A3.
- **A-B25 Wording.** Adopted: `PROJECT.md`'s "Draft" now says that the maintainer sends it in sevDesk while sending is
  off and the knotum API sends it on request once the maintainer turns sending on; M6 and M11 say the admin app. Its
  roadmap's Portal arc (item 5 on the stack's base, 6 on `main`) now says "the admin app" too.
- **A-B27 The children of a first top-up (L9).** Adopted: the credit account read (SFP-1a) carries `students` (`id`,
  `name`): every student for whom the CRM resolves the account's payer now (`students_paid_by`), by name; a top-up child
  outside them is `mixed_payers`. The empty preview listing children with 0 minutes is declined, as the create would
  refuse it. **Amended:** L9.
- **A-B28 Drift on an issued top-up (A3).** Adopted: from SFP-2b the refresh of an issued top-up sets `drift` to false;
  `sevdesk_amount_differs` takes its place and `accept-sevdesk-amount` clears it; a top-up draft keeps `drift` as any
  draft. After "Betrag übernehmen" the list item carries neither mark. SFP-2a is released only together with SFP-2b.
  **Amended:** Q16.
- **A-B26 A hand-written BuT invoice in the refresh (A3, L11).** Adopted inside SF6-9, so pending M19: the refresh of a
  `manual` invoice compares only sevDesk's net sum with `total_cents`.
- **A-B29 A reason on a cancellation (B4, L6).** Adopted into the API's M21 with a restriction, asked 2026-12-12 after
  the maintainer's Q11: an optional `reason` on `CancellationRequest` and `LessonResponse.cancellation`, of
  `CancellationReason` (`emergency`, `school` or `other`; shown "Notfall", "Schule", "Sonstiges"), absent when none is
  picked; no free text and no health value; only with status `cancelled` (a late family cancellation or a no-show), else
  a `422` of the request model; a `PUT` without it clears it, as does a status set through `PATCH`, and a `billable`
  sent alone keeps it; the preview takes none. A slice of its own, SF2-5b after SF2-5, pending the API's M21 until the
  maintainer confirms it there; until then B4 sends no reason. **Amended:** B4, L6, Q11.

`calendar-week.md` (#327) and `calendar-series.md` (#328): goal 1 uses none of their routes; CW-1 adds the reason
`tentative` to billing's calendar events (L10, G2).

`user-authentication.md`:

- **A-U1** needs no change: confidential clients with these grants and secrets with `expires_at` exist on `main`; G1
  sets them up.
- **A-U2 Session lifetime per client.** Left to this spec: the 30-day refresh token stays, which goal 1 accepts (the
  admin ends idle sessions itself).
- **A-U3 Own sessions and password (P1-2, api#158).** Released in v1.0.0 (knotum/api#474). Managing one's own
  sessions requires no `auth:users:manage`.
- **A-U4 Second factor.** The API's M25 gates turning sending on until this is answered; the maintainer's Q3: TOTP for
  the admin role comes later (MFA is the API's P2), and turning sending on waits for it, as M25 proposes.
- **A-U5 `Cache-Control: no-store` on token responses (api#163).** Released in v1.0.0 (knotum/api#475).
- **A-U6 The contract once the admin is live** (the API's `AGENTS.md` and `release-flow.md`). Left to this spec and
  decided in Q17: from the admin's first production release, a renamed or removed operation or field needs `!` and a
  site PR in the same release window; no release asset.
- **A-U7 Lockout of role accounts.** Left to this spec and decided in Q3: the lockout stays as it is; the admin account
  logs in with the provider's published address, and the maintainer accepts that anyone who knows it can lock the
  account for up to 15 minutes.

## Rules for implementing agents

- [`AGENTS.md`](../../AGENTS.md) applies in full. `Review: deep` (auth, money: every write that changes status,
  minutes, rate, deferral or charges): S4, S5, L1, L2, L3, L5, L6, L7, L8, L9, L10, L11, L12, I3 and I4. `Review:
evidence`: S1, S2a, S2b, S3, S6, U1 to U4, L4, I1, I2, G1 and G2.
- Never run the portal against a real knotum API or sevDesk, and never put its real client secret into a checkout's
  env file (AD-20, Q7); the stub or a local API with synthetic data only.
- Sync the contract only from an API release tag; a slice whose operation is not released waits. **Amended
  2026-12-15 by the maintainer:** until the API's next release, it may build as a draft PR on `sync --unreleased <branch>` of the API PR
  that adds the operation, and stays a draft until `sync <tag>` vendors the release.
- Before a screen slice, re-read its mockup: data, flows, columns, states and dialogs are binding (AD-06).
- A decision here changes only with the maintainer; an API answer that differs from a proposal above gets an
  **Amended** line before code follows it.

[billing]: https://github.com/knotum/api/blob/main/docs/specs/billing.md
[auth]: https://github.com/knotum/api/blob/main/docs/specs/user-authentication.md
[adr-0001]: https://github.com/knotum/api/blob/main/docs/decisions/0001-openapi-as-contract.md
