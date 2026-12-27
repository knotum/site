// Mutation score of the server kit (`just mutate`, decision E-07 in docs/specs/test-budget.md): the rate limiter, the
// client key and the sweeper moved here from the booking, whose score covered them. The safety net for pruning tests,
// not part of `just check`.
/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
const config = {
  testRunner: "vitest",
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: { configFile: "vitest.config.mts" },
  mutate: ["src/**/*.ts", "!src/**/*.test.ts"],
  coverageAnalysis: "perTest",
  reporters: ["clear-text", "progress", "html"],
  // The score table only; the HTML report lists the surviving mutants.
  clearTextReporter: { reportMutants: false, reportTests: false },
  htmlReporter: { fileName: "reports/mutation/index.html" },
  tempDirName: ".stryker-tmp",
  // Stryker rewrites relative paths of the tsconfig through TypeScript's JavaScript API, which TypeScript 7 no longer
  // has. Not needed: the tsconfig extends a package, so no path leaves the sandbox. A missing file skips the rewrite.
  tsconfigFile: "no-tsconfig-rewrite.json",
};

export default config;
