# knotum Site

The website of Nachhilfe Leon Weimann - marketing pages, appointment booking through Cal.com and the
payment links printed on invoices - as a pnpm/Turborepo workspace with the Next.js app in
[`apps/marketing`](apps/marketing) and shared packages in [`packages/`](packages). [`apps/portal`](apps/portal) is
the admin portal under construction ([`docs/specs/admin-app.md`](docs/specs/admin-app.md)).

## Development

Needs Node 26, `pnpm` and `just`. `just check`'s smoke test needs a one-time browser install:
`pnpm --filter @knotum/marketing exec playwright install chromium`.

The environment is optional. `apps/marketing/.env` (see `.env.example` next to it) holds `CAL_API_KEY`: without
it, the booker shows its "unconfigured" state; with it, the key must start with `cal_live_` and contain no
whitespace, or the server stops at start with an `[env]` line naming the rule. `.env.local.example` documents what
only local development needs. The portal's `apps/portal/.env.example` names the knotum API's three variables; left
empty, the portal runs "not configured".

| Command                                 |                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `just dev`                              | run the site (port 3000) and the portal (port 3001)                                       |
| `just check`                            | the full suite, green before every push; CI scopes pull requests to the areas they change |
| `just docker-build` / `just docker-run` | build and run the production image of an app locally (`marketing`, or `portal`)           |

Everything else is in the [`justfile`](justfile). One Dockerfile builds either app: the recipes take the app
(`just docker-build portal`), and `docker build --build-arg APP=<name> .` does the same; the default is the website.

## Operating the booking

Every booking attempt that reaches the server leaves exactly one line in the container log
(`[booking] <outcome> {…}`). The UI reports success only for `created`, which means Cal.com confirmed
the booking. The only personal detail is a masked e-mail (`ma***@example.com`), so a wrongly blocked
customer stays recognisable.

| Outcome        | Level | Meaning                                                       |
| -------------- | ----- | ------------------------------------------------------------- |
| `created`      | info  | Cal.com booked it (`calUid` is the booking in Cal.com)        |
| `slot_taken`   | info  | the slot was taken in the meantime                            |
| `blocked`      | warn  | the spam guard stopped it (`signal`) - can be a real customer |
| `rate_limited` | warn  | the IP hit the limit                                          |
| `rejected`     | warn  | server validation failed although the form checks the same    |
| `failed`       | error | Cal.com unreachable, unconfigured or answering with an error  |

```bash
docker logs <container> 2>&1 | grep -F "[booking]" | grep -vE "created|slot_taken"
```

Bookings that fail in the browser before they reach the server show up as the Umami event
`booking-failed`.

## Operating the payment link

Invoices from sevDesk link to `/zahlung?re=<invoice>&betrag=<amount>`, which redirects to the PayPal
checkout with amount and invoice number prefilled:

```
https://nachhilfe.leonweimann.de/zahlung?re=RE-1840&betrag=90,00%20EUR
```

The amount may look the way sevDesk writes it (`90,00 EUR`, `1.234,56 EUR`, or without a currency);
ambiguous figures like `1.234`, amounts below 0.01 € and above 5,000 € are rejected instead of
guessed. Recipient, currency and item name are constants in
`apps/marketing/src/modules/payment/model/invoice-link.ts` - a
link can only decide amount and invoice number, never the account. The page stays out of search
(`robots.txt`, `noindex`, and `unlistedRoutes` in `apps/marketing/src/lib/routes.ts`).

Each call leaves one line (`[payment] <outcome> {…}`) with invoice number and amount, no name, e-mail
or IP: `redirected` (info) or `rejected` (warn, with `reason` and the raw values). Repeated
`rejected` lines mean the sevDesk template is wrong.

```bash
docker logs <container> 2>&1 | grep -F "[payment] rejected"
```

## Releasing

The maintainer ships one release PR for the repository. Release-please owns the root version, changelog,
`vX.Y.Z` tag and both annotated image lines. The Compose files on `main` are templates for that release.
**Read each host's `/health` for the running version.** A skipped app keeps its image, settings and sessions.
Its template can name a tag that was never published for that app.

| App and GitHub environment | Raw Dokploy Compose                      | Service  | GHCR image                   | `HEALTH_URL`                              |
| -------------------------- | ---------------------------------------- | -------- | ---------------------------- | ----------------------------------------- |
| `marketing`                | [compose.yml](compose.yml)               | `app`    | `ghcr.io/knotum/site`        | `https://nachhilfe.leonweimann.de/health` |
| `portal`                   | [compose.portal.yml](compose.portal.yml) | `portal` | `ghcr.io/knotum/site-portal` | `https://lernen.leonweimann.de/health`    |

### What ships

On a release, [Release](.github/workflows/release.yml) starts [Deploy](.github/workflows/deploy.yml)
independently for each app. The [planner](scripts/plan-release.mjs) compares the app's live tag with the release
commit, covering skipped releases, a failed deployment or a manual rollback. A missing, unhealthy or unrecognised
baseline selects a build. A newer live version stops an automatic downgrade. A bad release or failed diff stops
that app. The job summary records the decision.

- The [input rules](scripts/release-inputs.mjs) select marketing for the website, documents and print kit,
  the portal for its app and API client, and each for changes to its own Compose settings.
- Shared code, lockfile, workspace, image build and unclassified changes select both. Tests, docs, changelog,
  the root version alone and the two annotated tag bumps do not trigger deployment.
- A selected app publishes its image and deploys automatically through its own GitHub environment.
  Each app queues its next comparison until the previous rollout finishes, so an immediate revert sees the
  latest live version. A portal deployment leaves the website and release-please free to run.
  The [shared deploy](https://github.com/knotum/workflows#multiple-deployment-targets) checks the selected
  file on `main`, the target and the stored image before writing. It verifies the deployment and the host's
  reported version. A failed app leaves the other job running.

### Before the first portal release

1. Confirm the API is running the [vendored contract](packages/api-client/contract/source.json) or a compatible
   release. Complete the client, account and API compatibility steps in [G1](docs/specs/admin-app.md#phase-g---go-live).
2. Keep the existing website Compose. Create a separate **raw** Compose in Dokploy and save
   [compose.portal.yml](compose.portal.yml) without deploying. Disable automatic deployments for both targets.
   Use [Dokploy's Environment tab](https://docs.dokploy.com/docs/core/docker-compose) for the portal's API
   origin (`KNOTUM_API_URL`, HTTPS without `/api/v1`), `KNOTUM_API_CLIENT_ID=knotum-portal` and
   `KNOTUM_API_CLIENT_SECRET`. Compose requires all three. Keep them out of the website, GitHub and checkouts.
3. Route each domain to the service above on port 3000 with HTTPS. Proxy the portal through Cloudflare.
   Verify the origin certificate covers the host and Traefik enforces Authenticated Origin Pulls (#303).
   Keep router configuration in Dokploy. Exclude both health paths from caching.
4. Restrict the `marketing` and `portal` GitHub environments to the `main` branch before any run.
   Leave required reviewers disabled for both environments. Give each its own
   `DOKPLOY_API_KEY` secret and `DOKPLOY_COMPOSE_ID` and `HEALTH_URL` variables. Verify the IDs are distinct
   and check the [shared inputs](https://github.com/knotum/workflows#calling-deployyml).
5. Once the workflow is on `main`, run **Build** for each app with `push=true`, no version and
   `tag_latest=false`. Confirm the Dokploy host can pull both resulting SHA tags and the last working website
   image. For website recovery, verify that both the host and this repository's Actions token can read
   the migrated image `ghcr.io/knotum/site:v1.2.7` (#315). Stop if recovery is unproven.
6. Run **Deploy** on `main` for each app with `dry_run=true` and the current root version. It checks the
   template, API access and stored target without a write. At `1.2.7` the website dry run also checks that
   Actions can read the migrated image manifest. It cannot prove a host pull, routing or login.
   Manual runs share queues with release jobs. Let that app's queued builds and deployments finish first
   so a manual check cannot replace a pending release job.
   Check the refreshed release PR bumps **both** image lines before merging it.
7. After release, check both health responses and the website. Verify portal login and logout through
   the public host, the security headers, and that direct origin access is refused. Hosting approval
   is separate from billing and sending decisions.

### Retry or restore one app

Check its running version, failed step, registry tag and compatibility with the current API and environment.
Rerun the failed jobs if the release is still current. If a build failed before publishing and the release has
since advanced, **Build** can restore the missing image from its exact release tag. Select that tag as
`source_ref`, its version as `version`, `push=true` and `tag_latest=false`. Only the current release can set
`latest`. For a missed deployment or a rollback, run **Deploy**
from `main`, choose one app and enter a known published `X.Y.Z` without `v`. Set `dry_run=false` only for
the intentional change. The job verifies the tag is in the history of `main`, checks its package version and
image in GHCR, then restores that release's complete Compose file for this app. If its template changed
since dispatch, start a fresh run after checking the new release. Verify both hosts afterwards.

There is no automatic rollback. A portal restart ends its in-memory sessions. Before its second successful
release, the fallback is to stop the portal and withdraw its route while correcting the failure.
A release before the portal existed cannot restore it. For website `1.2.7` only, recovery verifies the original
tag and uses the [Compose file from #315](https://github.com/knotum/site/blob/999942c97c0d5fb9f3be1a47aefe2099e984b58c/compose.yml).
The planner checks that only the image path changed. Keep the private copy available until the rollback window closes.
