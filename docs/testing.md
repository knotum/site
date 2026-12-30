# Testing

The test contract: which layer guards what, and what no test guards. `AGENTS.md` holds the rules an agent must not
break; this file holds their reason.

## Principle

A test guards behaviour someone relies on: a visitor, a keyboard or screen-reader user, the booking. It does not
guard an implementation detail, the previous behaviour of `main`, or the look. The look stays the maintainer's
manual check (E-12 in [`specs/foundation-refactor.md`](specs/foundation-refactor.md)).

During the foundation refactor, many browser tests pinned `main`'s exact behaviour (frame timings, mid-animation
opacity, hit-testing during an exit) so that a refactor could prove it changed nothing. That bar was for the
refactor only: older suites may still hold such equivalence checks, and a pruning PR removes them. From now on this
contract is the reference, not `main`'s former behaviour.

## Layers

Each behaviour is guarded on the cheapest layer that can see it, and on one layer only.

| Layer     | Tool                                                                                                                                                                          | Guards                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Does not guard                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| Logic     | Vitest, node: `*.test.ts` in the packages, `apps/marketing/src` and `apps/portal/src`, [`tests/`](../tests/), [`scripts/`](../scripts/) (`just test`)                         | booking logic, dates and time zones, schemas, config, prices; money and data paths also get a mutation probe; the documents parser (`packages/documents`): every build error with its file and line, the directive guard, the registry, a tree's text (`documentTextLines`); the legal PDFs through the pinned Typst: each shows its tree's text (tree-equals-PDF), links only to absolute addresses and its own sections' headings, has the same bytes twice, and the Typst walker covers the registry and ends a line at a `break` | -                                              |
| Component | Vitest, jsdom: `*.test.tsx`; `apps/marketing` and `apps/portal` have their own `components` project (`vitest.config.mts`) (`just test`)                                       | the public API and props, ARIA attributes, state changes; a legal page's `<article>` shows its document tree's text, and the renderer map covers the registry                                                                                                                                                                                                                                                                                                                                                                        | focus order, layout, motion                    |
| Widget    | Playwright against the built Storybook: [`packages/ui/e2e/`](../packages/ui/e2e/) (`just widgets`)                                                                            | each widget's keyboard and screen-reader contract after its [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) pattern: role and name, keys, focus in, out and back, dismissal. The only place for widget behaviour. Smoke: every story renders without console or page errors                                                                                                                                                                                                                                                         | how a page wires the widget                    |
| Page      | Playwright against the production build: [`apps/marketing/e2e/`](../apps/marketing/e2e/), and `apps/portal/e2e/` against the stub API of `packages/api-client` (`just smoke`) | what only a page shows (below)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | widget details the widget layer already guards |

Run booking checks without a live Cal.com key in the worktree or shell. The logic tests cover two safeguards.
With `CLAUDECODE=1`, the server drops the key in `parseServerEnv`. Turbo passes through `CLAUDECODE` and
`CAL_API_KEY` when supplied ([`tests/`](../tests/)).

The print kit (`packages/print-kit`) stays dependency-free, so its own tests use `node --test` instead of Vitest
(`just test` runs them): the specimen compiles through the pinned Typst as PDF/A-2a and PDF/UA-1 with the kit's
fonts only, and the runner refuses a wrong SHA-256 and ignores a Typst on the `PATH`. Drift tests in
[`tests/`](../tests/) keep its colours and logo equal to the website's. The look of its pages stays a manual check.
PDF/A-2a and PDF/UA-1 conformance of the legal PDFs is a local check, with veraPDF 1.30.4 pinned by digest:
`docker run --rm --network none -v <dir>:/data verapdf/cli@sha256:3252b49319482369382ab44bcc661d5f7ac6f14d0d5d84a62df2d89b936c28c0 --flavour 2a /data`,
and again with `--flavour ua1`.

## Page layer

- **Smoke:** every route renders without console errors; the 404 too. Each legal PDF answers with this build's bytes
  as `application/pdf`, and `/agb` and `/datenschutz` link exactly their PDFs as downloads.
- **Wiring:** the current page is marked; the 1080px breakpoint hands over between mobile and desktop navigation;
  client navigation leaves no overlay behind; the platform popover and the duration list are never open together.
- **Booking:** the whole keyboard path to a valid form, never submitting; the availability states (days, empty,
  error, unconfigured); the calendar across time zones and month bounds; each step change moves focus to what
  replaced the control that was used, and a failed booking is announced in the status region (a confirmed one
  cannot be reached without a real booking, so its announcement is guarded on the component layer).
- **Motion:** only two things. A declared animation runs at all and ends in its end state (the Tailwind v4
  `translate`/`scale` trap in [`AGENTS.md`](../AGENTS.md)); with reduced motion, everything is at its end state at
  once.
- **Layout:** only regressions of named bugs: the anchor below the sticky header, the 1080px gap, the pointer
  cursor on enabled buttons, the quote's bottom spacing on `/ueber-mich`.

## Contracts per area

A new app, module or domain adds its row here in its first slice, from its spec: what a user relies on, and what
costs money, rights or data when wrong (auth and roles, money, personal data, writes). No contract row, no test.

| Area                                                                                         | Contract                                                      |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Marketing site (`apps/marketing`, `packages/ui`, `packages/documents`, `packages/print-kit`) | the [layers](#layers) above and the [page layer](#page-layer) |
| Portal (`apps/portal`)                                                                       | the [portal contract](#portal-contract) below                 |
| Server kit (`packages/server`)                                                               | the helpers' behaviour, on the logic layer: below             |
| API client (`packages/api-client`)                                                           | the _Contract_ row of the [portal contract](#portal-contract) |

### Server kit

`packages/server` holds what both apps share and nothing of a domain; its tests are logic tests that moved with the
helpers: a log line is one line per outcome and untrusted context cannot forge another, an untrusted value is bounded,
the client key comes from the proxy's headers (an IPv6 address by its /64), the rate limiter is bounded and forgets
an address once it left the longest window, and the sweeper starts lazily and stops when its store is empty. Each
app's own limiter, limits and log stay with the app and are tested there.

### Portal contract

The admin's rows (goal 1, [`specs/admin-app.md`](specs/admin-app.md)). The money and
session rows get mutation probes. Against the stub API, never a live one.

| Contract       | What a user relies on, or what costs money, rights or data when wrong                                                                                                                                                                                                                             | Layer                                                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Session        | No page, route handler or action answers without a valid session; a forged or expired cookie lands on `/login`; logout ends the session and revokes it with the login's client                                                                                                                    | page (forged cookie, logout); logic (store, lifetime, refresh)                                                          |
| Tokens         | No token or secret reaches the browser                                                                                                                                                                                                                                                            | page: scan of HTML, RSC payloads and static assets                                                                      |
| Login gate     | Only role `admin` with the billing scopes gets a session; a login of another role looks like a wrong password and is revoked                                                                                                                                                                      | logic                                                                                                                   |
| Throttle       | Per client key, counted at the start, forgiven only when the password was never checked                                                                                                                                                                                                           | logic                                                                                                                   |
| Contract       | The generated schema matches the vendored contract; a wrong path, method or body fails the typecheck                                                                                                                                                                                              | logic, typecheck                                                                                                        |
| Money display  | Every amount, sum and count is the API's value, formatted; nothing is added up                                                                                                                                                                                                                    | component (the fixture's sums differ from their rows); logic (formatters)                                               |
| Invoice list   | Each tab reads the API's view and a search its `q`, 50 a page; a tab or a search opens the first page, a page keeps both; a row opens by click; a page past the last shows the last; every amount, sum, count and state is the API's; a code without a label shows the generic mark and is logged | logic (reads, codes), component (links, labels), page (tabs, search, paging and A2's box against the stub)              |
| Invoice detail | The aside shows the invoice's number (none for a draft), state, amounts, part payment, positions, history and a top-up's use as the API sent them, sevDesk's sum while the API marks a difference; an unknown id is its not-found state; a failed read leaves the list; no session, no read       | logic (read, codes, use), component (amounts), page (refused session; each state of I2's check against the stub)        |
| Create invoice | The block's previewed lessons with the preview's fingerprint; an outdated preview never creates; one create per click; a send only while the API reports sending on; every outcome visible; no raw sevDesk placeholder                                                                            | logic (action), component (check); page (the page read again, focus)                                                    |
| Lesson writes  | One call per action, changed fields only. Show refusals. Uncertain unless status, lesson and changes match. A second click writes nothing; until the answer no field changes; an outcome outlives its row; no row bills or overwrites an unseen decision, duration, mark or start                 | logic, component                                                                                                        |
| Cancellation   | Every choice reaches the API as made; the suggestion is the API's, asked anew for a corrected time; a pick made in B4 holds, flagged when it does not fit; no time is made up; until the answer no field changes                                                                                  | logic, component                                                                                                        |
| Recordings     | Refresh, discard, cancellation, reconcile, settle, manual invoice and accepted amount send one call. A3 offers actions only in the listed states and asks for confirmation. Verify the invoice id and resulting state. Refusals leave it intact                                                   | logic (action, offer), component (confirmation, answer), page (I3's check against the stub; settle: one call per click) |
| Navigation     | Only the screens that exist are offered, the current page is marked, `/` sends a role to its area; the footer's sync time is the API's or nothing, and never breaks the shell                                                                                                                     | logic (model, redirect, sync read); component (sync time); page (login spec)                                            |
| Headers        | Every portal response is `noindex`, not frameable and carries the CSP                                                                                                                                                                                                                             | page (smoke)                                                                                                            |
| Theme          | Follows the system until the toggle overrides it; the choice survives a reload; the CSP blocks neither the provider's script nor its style, after a refresh of the layout too                                                                                                                     | page                                                                                                                    |
| Logs           | One line per login attempt and write, ids only                                                                                                                                                                                                                                                    | logic                                                                                                                   |

## Release selection

The two apps share a release. A wrong skip can leave a changed app running old code and the deployment path
only runs on a release or manual dispatch. The root Vitest suite compares synthetic git trees for app ownership,
shared inputs, moves and version-only bumps. It exercises the planner with synthetic health responses and
history, including an older live version, an absent host, a downgrade, manual recovery and a read-only preflight.
The shared workflow repository tests the write boundary against a fake Dokploy API. The maintainer verifies
the real targets, registry access and hosts using the [release checklist](../README.md#before-the-first-portal-release).

## Out of scope

- Frame or pixel comparisons: opacity mid-animation, reversed sweeps, sub-pixel offsets.
- Comparisons against `main`'s former behaviour, and probes taken over from reviews.
- Library internals (for example Radix focus guards), unless they caused a bug that was fixed.
- The same behaviour asserted on both the widget and the page layer.
- Fixed waits (`waitForTimeout`): wait for a state instead.
- Configuration for its own sake (workflows, Dockerfile, release config, lockfile, token values, export lists,
  constants, copy, agent tooling): a broken config fails the build or CI by itself. A config test stays only when it
  catches a failure nothing else shows before production, and its docstring names it.

For example, "Escape closes the popover and focuses its trigger" belongs on the widget layer; "a popover that faded
out takes no hit at exactly 120 ms" is a timing probe and belongs nowhere.

## Rules

1. A test's title states what a user experiences; reading the title tells the contract.
2. A fixed bug gets one regression test, on the cheapest layer that can see it.
3. A design change may update tests while the contract holds; changing the contract changes the spec first.
4. Equivalence checks for a refactor ("nothing changed") are allowed, but they live in that refactor's PR evidence or
   are removed when it merges; they do not stay in the suites. One exception: the wording fixtures of the legal pages
   (`apps/marketing/src/app/<route>/page.wording.txt`) stay until the follow-up text PR of
   [`specs/documents.md`](specs/documents.md) (its open question 1).
5. The markup comparison of [`specs/documents.md`](specs/documents.md) is such PR evidence:
   `just markup-compare [--base <ref>]` builds the base (default `origin/main`) and the checkout with `CAL_API_KEY=`,
   then diffs every prerendered page's `<head>` and DOM; `just check` does not run it.
