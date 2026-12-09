// Mutation scores of the booking and payment logic (`just mutate`, decision E-07 in docs/specs/test-budget.md):
// the safety net for pruning tests, not part of `just check`.
/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
const config = {
  testRunner: "vitest",
  plugins: ["@stryker-mutator/vitest-runner"],
  vitest: { configFile: "vitest.config.mts" },
  mutate: [
    "src/modules/booking/**/*.{ts,tsx,mts}",
    "src/modules/payment/**/*.{ts,tsx,mts}",
    "!src/**/*.test.*",
  ],
  coverageAnalysis: "perTest",
  reporters: ["clear-text", "progress", "html"],
  // The score table only; the HTML report lists the surviving mutants.
  clearTextReporter: { reportMutants: false, reportTests: false },
  htmlReporter: { fileName: "reports/mutation/index.html" },
  tempDirName: ".stryker-tmp",
  // Some tests spawn processes (the documents build, Typst) and run for seconds; under load a surviving mutant would
  // otherwise hit the timeout and count as detected, so the score would follow the machine's load. Only a real
  // endless loop takes a minute.
  timeoutMS: 60_000,
  // Stryker rewrites relative paths of the tsconfig through TypeScript's JavaScript API, which TypeScript 7 no longer
  // has. Not needed: the tsconfig extends a package, so no path leaves the sandbox. A missing file skips the rewrite.
  tsconfigFile: "no-tsconfig-rewrite.json",
};

export default config;
