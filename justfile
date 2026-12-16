set shell := ["bash", "-cu"]

# --- Quality ---

format:
    pnpm format

format-check:
    pnpm format:check

lint:
    pnpm lint

typecheck:
    pnpm typecheck

# Design ratchet: counts of design-system bypasses may only fall (design-ratchet.json).
ratchet:
    node scripts/design-ratchet.mjs

ratchet-update:
    node scripts/design-ratchet.mjs --update

# `next build` type-checks the apps; `typecheck` covers the packages it does not (incl. stories).
static-checks: format-check lint typecheck ratchet

# Agent loop: static checks plus logic and component tests; browser layers run in CI.
verify: static-checks test

# The full suite, before a push that touches routes, the booking UI or packages/ui widgets; CI scopes pull requests to the areas they change (ci.yml).
check: static-checks test build smoke widgets

# `check` with every browser test three times, to surface flaky tests (CI on the release PR); `app` limits it to one app.
check-repeat app="*": static-checks test build
    pnpm --filter "./apps/{{ app }}" e2e --repeat-each=3
    pnpm --filter @knotum/ui widgets --repeat-each=3

# --- Site ---

dev:
    pnpm dev

build:
    pnpm build

# --- Testing ---

test:
    pnpm test

# Functional smoke test against the production build (needs `playwright install chromium` once).
smoke:
    pnpm smoke

# Browser checks against a fresh static Storybook build (shares the installed Chromium).
widgets:
    pnpm widgets

# Mutation scores of booking, payment, the documents parser and the server kit (docs/specs/test-budget.md, E-07);
# local only, not part of `check`. Each package writes its HTML report to reports/mutation/.
mutate:
    cd apps/marketing && pnpm exec stryker run
    cd packages/documents && pnpm exec stryker run
    cd packages/server && pnpm exec stryker run

# PR evidence for docs/specs/documents.md: diffs every prerendered page against a base ref (default origin/main).
markup-compare *args:
    node scripts/markup-compare.mjs {{ args }}

# --- Docker ---

# Builds the image of an app (`marketing` or `portal`).
docker-build app="marketing" image=("knotum-" + app + ":local"):
    docker build --build-arg APP={{ app }} -t {{ image }} .

# CLAUDECODE passes through, so in an agent session the server drops the Cal.com key the env file holds.
docker-run app="marketing" image=("knotum-" + app + ":local"):
    docker run --rm --env-file apps/{{ app }}/.env -e CLAUDECODE -p 3000:3000 {{ image }}
