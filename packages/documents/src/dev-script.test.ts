/**
 * `dev` re-runs the build, which typesets the PDFs, whenever one of its inputs
 * changes: the print kit's sources among them, but never the kit's `.cache/`,
 * where each write of the Typst download would restart the build mid-download.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";

const packageRoot = path.join(import.meta.dirname, "..");
const kit = path.join(packageRoot, "..", "print-kit");

const watchPaths = (): string[] => {
  const manifest = JSON.parse(
    readFileSync(path.join(packageRoot, "package.json"), "utf8"),
  ) as { scripts: { dev: string } };
  return [...manifest.scripts.dev.matchAll(/--watch-path=(\S+)/g)].map(
    (match) => path.resolve(packageRoot, match[1]!),
  );
};

test("dev watches the content, the build, the walker and the print kit's sources", () => {
  const watched = watchPaths();
  for (const input of ["content", "src", "typst"])
    expect(watched).toContain(path.join(packageRoot, input));
  for (const input of ["lib.typ", "src", "fonts", "assets"])
    expect(watched).toContain(path.join(kit, input));
});

test("every path dev watches exists", () => {
  for (const watched of watchPaths()) expect(existsSync(watched)).toBe(true);
});

test("dev never watches the print kit's download cache", () => {
  const cache = path.join(kit, ".cache");
  for (const watched of watchPaths()) {
    expect(cache.startsWith(`${watched}${path.sep}`)).toBe(false);
    expect(watched === cache || watched.startsWith(`${cache}${path.sep}`)).toBe(
      false,
    );
  }
});
