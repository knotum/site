# Spec: Test budget (fewer, readable tests that guard the contract)

> Status: Implemented (2026-12-05) - A1 to C1. Test files 112 -> 100, test lines 17,938 -> 15,396, cases
> 1,961 -> 1,402; `just check` 142 s -> 135 s; mutation scores unchanged (booking 60.35 %, payment 89.80 %, parser
> 79.30 %). Full table in [Measurements](#measurements). **Amended 2026-12-12:** the guard hook and its table
> (E-09, B2) were replaced by permission rules and a code check under `CLAUDECODE=1`.
> **Amended 2026-12-18.** The rules below record the original rollout. The current [test budget](../../AGENTS.md#test-budget)
> requires added and deleted test titles, with reasons for deletions, under _Testing_. The `Tests: +N / −M` count
> from E-05 is no longer required. A [handoff](https://github.com/knotum/.github/blob/main/docs/agent-work.md#handoff)
> is needed only when unfinished work changes hands and the next contributor lacks context.
> **Amended 2026-12-30.** The permission rules now live on each machine. The booking check stays in the server.
> Follow the [current booking instructions](../../AGENTS.md#data-protection-and-secrets).
> Builds on [`docs/testing.md`](../testing.md) (the test contract, from [`foundation-refactor.md`](foundation-refactor.md)).
> It is also the decision record for the arc.

## Problem statement

Agent-written tests have outgrown the code: 112 test files with 17,938 lines against about 22,000 lines of non-test
code (tracked `.ts`, `.tsx`, `.mts`, `.mjs`, `.js`, `.typ` and `.css` files outside tests and stories), and
`just check` takes about six minutes for a marketing site with one booking flow.

- **The maintainer reads test titles, not test code.** Most tests add maintenance, not confidence: a title that
  does not say what a user relies on guards nothing anyone checks.
- **The contract exists, the suites do not follow it.** `docs/testing.md` already says which layer guards what; the
  browser suites still hold widget details and motion timings, the component tests repeat the widget layer's
  keyboard checks, and `tests/` pins configuration a broken build would show by itself.
- **Nothing keeps agents to it.** `AGENTS.md` lets an agent decide on tests alone, and nothing bounds how many
  lines a PR adds.

## Goals

1. Every test guards a row of `docs/testing.md`; a new area adds its row before its first test.
2. Agents and reviewers have a budget they can check in a PR: case counts, line ratio, titles.
3. The suites shrink to the contract with **no loss in what they catch**, shown by mutation scores of the logic that
   costs money, rights or data when wrong.
4. Agents get a fast inner loop (`just verify`) without the browser layers.

## Non-goals

- **No change to CI.** CI keeps running the full suite on `main` and the scoped suite on pull requests.
- **No new tests**, except where a pruned contract row would otherwise lose its only guard.
- **No production code change.** A pruning slice changes tests only.
- **No change to `.claude/hooks/guard.mjs`** (E-09).
- **Mutation testing in `just check` or CI.** `just mutate` is a local safety net for pruning.

## Decisions

| #    | Decision                                                                                                                                                                                                                                                                                                                                                  | Date                                       |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| E-01 | `AGENTS.md`: "tests" leaves _Decide yourself_; a _Test budget_ section follows _How we work_, verbatim as in [Target shape](#agentsmd-test-budget). Amended: a deleted failing test is named in the chat handoff, since #333 removed _For the maintainer_ from the PR.                                                                                    | 2026-12-05, maintainer; amended 2026-12-07 |
| E-02 | `AGENTS.md`, _Definition of done_: "A review asks for a new test only where a contract row is unguarded, and lists tests in the diff that guard no contract as deletion candidates."                                                                                                                                                                      | 2026-12-05, maintainer                     |
| E-03 | `docs/testing.md`: the configuration rule of E-01 under _Out of scope_, and a section _Contracts per area_ (marketing: the existing layers; portal: "no contract yet; its first slice adds one").                                                                                                                                                         | 2026-12-05, maintainer                     |
| E-04 | `docs/specs/README.md`: a `## Test contract` section in the shape between Requirements and Timeline; a `_Tests:_` line in the slice template; "Tests follow the contract"; the slice-size bullet counts tests and many files (about 400 lines the maintainer reads); "An unattended arc lands as a stack". Wording in [Target shape](#docsspecsreadmemd). | 2026-12-05, maintainer                     |
| E-05 | `.github/pull_request_template.md`: a `Tests: +N / −M cases` line with the added titles and a collapsed block for the deleted ones.                                                                                                                                                                                                                       | 2026-12-05, maintainer                     |
| E-06 | `justfile`: `verify: static-checks test`, the agent loop. `AGENTS.md`: agents run `just verify` while working and before a push; `just check` before a push only when the change touches routes, the booking UI or `packages/ui` widgets. CI is unchanged.                                                                                                | 2026-12-05, maintainer                     |
| E-07 | Stryker (vitest runner) as a dev dependency, `just mutate`, scoped to `apps/marketing/src/modules/booking`, `apps/marketing/src/modules/payment` and `packages/documents/src/parse`; not part of `just check`. A pruning slice may not lower these scores, except for mutants it shows to be equivalent.                                                  | 2026-12-05, maintainer                     |
| E-08 | Kept regardless: `tests/turbo-env` (the empty `CAL_API_KEY` passthrough that prevents real bookings), the print-kit drift test, the `cn` drift test, the legal wording fixtures (`docs/testing.md` rule 4), the documents parser's error tests, all booking and payment logic tests unless they duplicate one another.                                    | 2026-12-05, maintainer                     |
| E-09 | `.claude/hooks/guard.test.mjs` is byte-identical with knotum/api's copy. This arc rewrites it; knotum/api copies the result after the merge. `guard.mjs` stays untouched.                                                                                                                                                                                 | 2026-12-05, maintainer                     |

## Rules of the arc

- **A pruning slice changes tests only**, never production code. A test that looks like it found a real bug stops
  its deletion; the chat handoff names it (#333 moved maintainer notes out of the PR).
- **No loss in what the tests catch.** Every B slice states the mutation scores and the `just check` time before and
  after; a deletion that would lower a score, or that touches E-08, is asked about first (one numbered message, each
  with a proposal). Everything else the implementing agent decides, with the reason in the PR's decisions.
- **A deletion names its cover**: the layer and test that guard the same behaviour, or "no contract".
- Pruning PRs are `test:` or `chore:` and cut no release. `Review: evidence`, except B4 and anything touching the
  booking flow: `deep`.
- **Counting**, the same in every PR of the arc: test files are the tracked `.ts`, `.tsx`, `.mts`, `.mjs` and `.js`
  files whose path holds `.test.`, `.spec.`, `/test/` or `/e2e/`; lines are `wc -l` over them; cases are what the
  runners report (Vitest, `node --test`, Playwright `--list`); step times come from one `CAL_API_KEY= TURBO_FORCE=1`
  run of each `just check` step on the maintainer's machine, so the turbo cache does not hide a step.

## Target shape

### AGENTS.md: Test budget

After _How we work_, verbatim:

```markdown
## Test budget

- A test guards a contract in `docs/testing.md`. A new app, module or domain adds its contract there in its
  first slice, from its spec: what a user relies on, and what costs money, rights or data when wrong (auth and
  roles, money, personal data, writes). No contract row, no test.
- Within a contract, a new test needs a bug it would catch; a fixed bug gets one regression test, on the
  cheapest layer that can see it.
- Configuration is not tested for its own sake (workflows, Dockerfile, release config, lockfile, token values,
  export lists, constants, copy, agent tooling): a broken config fails the build or CI by itself. A config test
  stays only when it catches a failure nothing else shows before production, and its docstring names it.
- Scratch checks while working are fine; commit only tests that guard a contract.
- Prefer a row in an existing table (`test.each`) over a new test; a new test file needs its reason in the PR.
  No expected value computed by the code under test; no mock of the unit under test.
- A PR adds fewer test lines than code lines; more needs one sentence of reason in the PR.
- A failing test that guards no contract is deleted, not repaired; name it in the chat handoff.
- The PR body states `Tests: +N / −M cases` and lists the title of every added test; deleted titles go into a
  collapsed `<details>` block.
```

### docs/specs/README.md

- _Shape_: `## Test contract` between Requirements and Timeline: "what the arc's tests guard, per layer: what a user
  relies on, and what costs money, rights or data when wrong; the first slice adds it to docs/testing.md".
- Slice template: `- _Tests:_ the contract rows this slice guards, or "none".`
- "**Tests follow the contract.** A spec names what its tests guard before any slice writes one; a spec without a
  test contract is not ready, and a test outside it needs a reason in the PR."
- The slice-size bullet becomes: "**A slice fits one review.** It lands as one PR with its tests and adds at most
  about 400 lines the maintainer has to read, tests included; deletions, pure moves and renames, generated files and
  `pnpm-lock.yaml` do not count. Many files count against it too. A larger requirement is split."
- "**An unattended arc lands as a stack**, one PR per slice; only the slice that makes the change visible is `feat:`
  or `fix:`, the others `refactor:`, `test:` or `chore:`. A mechanical change (moves, renames, generated code) may
  land as one large PR with `Review: evidence`; money, auth and data protection never do."

### Commands

```text
just verify   static-checks + test: the agent loop (browser layers run in CI)
just check    unchanged, the full suite
just mutate   Stryker over booking, payment and the documents parser; local only
```

## Requirements

### Phase A - Rules and baseline

**A1 - Rules.** _(after this spec)_

- _Technique:_ E-01 to E-06: `AGENTS.md` (_Test budget_, _Decide yourself_, _Definition of done_, _Commands_),
  `docs/testing.md` (_Out of scope_, _Contracts per area_), `docs/specs/README.md`, the `verify` recipe. E-05 needs
  no change here: since #333 the organisation's pull request template carries `Tests: +N / −M`, the new test titles
  and a _Deleted tests_ block.
- _Check:_ none visible.
- _Tests:_ none.
- _Acceptance criteria:_
  - [x] The texts of E-01, E-02 and E-04 appear verbatim; `just verify` runs `static-checks` and `test`.

**A2 - Baseline.** _(after A1)_

- _Technique:_ `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` as dev dependencies; a Stryker config in
  `apps/marketing` (booking, payment) and in `packages/documents` (`src/parse`); `just mutate` runs both. The
  baseline goes into [Measurements](#measurements).
- _Check:_ none visible.
- _Tests:_ none.
- _Acceptance criteria:_
  - [x] `just mutate` reports a score per scope; `just check` does not run it.
  - [x] [Measurements](#measurements) holds each `just check` step's time and the three mutation scores.

### Phase B - Pruning

Each B slice states, in its PR, the mutation scores and the `just check` time before and after, and the counts of
the [counting rule](#rules-of-the-arc).

**B1 - Configuration tests.** _(after A2)_

- _Technique:_ delete `tests/ci-workflow`, `dockerfile`, `eslint-peer`, `release-config`, `single-react`,
  `triage-workflow`; keep `turbo-env` and `print-kit` (E-08). Dev dependencies only they used go.
- _Check:_ none visible.
- _Tests:_ none added.
- _Acceptance criteria:_
  - [x] `tests/` holds `turbo-env` and `print-kit` only; `just verify` is green.

**B2 - The guard's table.** _(after B1)_

- _Technique:_ `.claude/hooks/guard.test.mjs` becomes one table, command -> expected decision (`allow`, `ask`,
  `block`), at least one row per rule in `guard.mjs`, a few hundred lines; it still covers the rules that fire only in
  knotum/api (E-09).
- _Check:_ none visible.
- _Tests:_ the guard's rules (agent tooling, which E-01 otherwise leaves untested: a wrong guard lets an agent book,
  merge or read a secret, which nothing else shows).
- _Acceptance criteria:_
  - [x] Every rule name of `guard.mjs` appears in at least one row; `node --test .claude/hooks/` is green.

**B3 - The page layer.** _(after B2)_

- _Technique:_ `apps/marketing/e2e/a11y.spec.ts` and `motion.spec.ts` keep only `docs/testing.md`'s _Page layer_:
  widget behaviour that `packages/ui/e2e` guards goes; keyboard paths at one width; motion only its two checks.
- _Check:_ none visible.
- _Tests:_ the page layer's wiring, booking and motion rows.
- _Acceptance criteria:_
  - [x] Every deleted title names the widget or page test that covers it, or "no contract".
  - [x] `CAL_API_KEY= just smoke` is green.

**B4 - The component layer.** _(after B3)_

- _Technique:_ `packages/ui/src/**/*.test.tsx` lose the keyboard behaviour that `packages/ui/e2e` guards; they keep
  props, API, ARIA attributes and state changes.
- _Check:_ none visible.
- _Tests:_ the component layer's rows for `@knotum/ui`.
- _Acceptance criteria:_
  - [x] Every deleted title names the widget test that covers it; keyboard behaviour without a widget test stays.
  - [x] `just verify` and `just widgets` are green.

**B5 - Meta tests.** _(after B4)_

- _Technique:_ of `packages/ui`'s exports, stories and token-value tests and `apps/marketing`'s `layout-imports`,
  `breakpoints` and `boundaries` tests, delete what lint, the ratchet or the build already enforce; the `cn` drift
  test stays (E-08).
- _Check:_ none visible.
- _Tests:_ none added.
- _Acceptance criteria:_
  - [x] Each deleted file names what enforces its rule instead; each kept one names the failure only it shows.

### Phase C - Status

**C1 - Status.** _(after B5)_

- _Technique:_ the status block gets the before/after table of [Measurements](#measurements); the spec is marked
  Implemented.
- _Check:_ none visible.
- _Tests:_ none.
- _Acceptance criteria:_
  - [x] The table holds test files, test lines, cases, each step's time and the mutation scores, before and after.

## Test contract

This arc writes no new contract: it prunes the suites to the one in `docs/testing.md` and adds _Contracts per area_
there (A1). The mutation scores of E-07 are its evidence that nothing it deletes guarded booking, payment or the
documents parser.

## Measurements

Filled by A2 (baseline) and C1 (after, on B5). Counted by the [counting rule](#rules-of-the-arc); each
`just check` step timed once on the maintainer's machine (Apple silicon, warm, turbo cache bypassed with
`TURBO_FORCE=1`), so the times compare with each other, not with CI.

| Measure                                        | Baseline (A2, 2026-12-05) | After (C1)        |
| ---------------------------------------------- | ------------------------- | ----------------- |
| Test files                                     | 112                       | 100               |
| Test lines                                     | 17,938                    | 15,396            |
| Cases: Vitest (documents, marketing, ui, root) | 155, 252, 222, 74         | 155, 210, 185, 29 |
| Cases: `node --test` (print kit, guard)        | 16, 973                   | 16, 558           |
| Cases: Playwright (page, widgets)              | 102, 167                  | 82, 167           |
| Cases, all                                     | 1,961                     | 1,402             |
| `format-check`                                 | 7 s                       | 4 s               |
| `lint`                                         | 6 s                       | 5 s               |
| `typecheck`                                    | 2 s                       | 1 s               |
| `ratchet`                                      | 0 s                       | 0 s               |
| `test`                                         | 15 s                      | 13 s              |
| `build`                                        | 6 s                       | 5 s               |
| `smoke`                                        | 33 s                      | 32 s              |
| `widgets`                                      | 73 s                      | 75 s              |
| `just verify` (static checks and `test`)       | 30 s                      | 23 s              |
| `just check`, all steps                        | 142 s                     | 135 s             |
| Mutation score: booking                        | 60.35 %                   | 60.35 %           |
| Mutation score: payment                        | 89.80 %                   | 89.80 %           |
| Mutation score: documents parser               | 79.30 %                   | 79.30 %           |

- The problem statement's "about six minutes" was an estimate; here the steps sum to 142 s, three quarters of it the
  browser layers (`smoke`, `widgets`).
- A mutation score counts killed and timed-out mutants over all valid ones, `no coverage` included. `timeoutMS` is a
  minute: with Stryker's default, tests that spawn the documents build or Typst let surviving mutants time out under
  load, and the parser's score moved between 80.7 % and 90.8 % across runs of the same tests. With the long timeout
  two runs gave the same counts. `just mutate` writes the surviving mutants to each package's
  `reports/mutation/index.html`.
- Low files at the baseline, for a later arc and not this one: `booking/server/availability*.ts` (no unit test reaches
  them), `model/validation.ts`, `model/mapping.ts`, `components/select-step.tsx`.

## Timeline / phasing

The arc lands as one `gh stack`: this spec, A1, A2, B1 to B5, C1, in that order, without waiting for merges. The B
slices touch disjoint files and may be prepared in parallel; they are measured in stack order. Shared files: this
spec (A2, every B slice's status, C1), `AGENTS.md` and `docs/testing.md` (A1 only), `package.json` and
`pnpm-lock.yaml` (A2, B1).

## Open questions

None.

## Rules for implementing agents

[`AGENTS.md`](../../AGENTS.md) applies in full, including the _Test budget_ from A1 on. A deletion that would lower a
mutation score or touches E-08 is asked about first; everything else is decided, with the reason under _For the
maintainer_. Run booking checks without a live Cal.com key.
