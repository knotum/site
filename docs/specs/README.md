# Specs

Use the [shared spec pattern](https://github.com/knotum/.github/blob/main/docs/spec-pattern.md) for scope,
decisions, tests and progress. Follow the [Site guide](../../AGENTS.md) and [local test contract](../testing.md).
The [foundation refactor](foundation-refactor.md) shows the format. Its one-PR-per-slice plan applied to that rollout.

## Shape

Describe the outcome and how to check it. For work across the API and portal, use the same example on both sides.
Use numbered decisions such as `E-01` with dates, followed by rules, the target structure and any phases.
When the work needs slices, give each a stable ID such as `D2`, its prerequisites and any shared files.
One issue can cover several slices and PRs. Keep technical steps in the implementation plan.
Record whether the spec is also the decision record. Date amendments in the status or decision table.

## What makes a spec work for agents

- Every slice needs a _Check_ line. Name the routes, states and content the maintainer should inspect.
  Include them in the PR and use “none visible” for internal work.
- A refactor must preserve what visitors see. Stop and report an unexpected visual change.
- Include tests and the number of files when sizing reviews. Exclude generated files and `pnpm-lock.yaml`.

## Rules

Keep private notes out of the repository. Link versioned phase plans in `docs/plans/` from the relevant
slices. Follow the repository's rules alongside the spec and ask if they conflict.
