/**
 * The documents build: `content/*.md` (with `content/partials/*.md`) ->
 * `dist/documents.json` (every tree, keyed by slug), `dist/meta.json`
 * (version and dates per slug, E-15) and `dist/<slug>.pdf` for every document
 * with a `pdf` target (A4), so every app build and every image serves the
 * PDFs of the text it renders. An error in a document prints its file and
 * line, a failed typesetting Typst's message, and both exit non-zero.
 *
 *   node src/build.ts [--content <dir>] [--out <dir>]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { DocumentError } from "./parse/index.ts";
import { TypesetError, writePdfs } from "./pdf.ts";
import { defaultContentDir, readDocuments } from "./read.ts";
import type { DocumentTree } from "./schema/index.ts";

const packageRoot = path.join(import.meta.dirname, "..");

/** Parses the content directory and writes the trees and the versions; returns the trees. */
export function buildDocuments({
  contentDir = defaultContentDir,
  outDir = path.join(packageRoot, "dist"),
} = {}): Record<string, DocumentTree> {
  const trees = readDocuments(contentDir);
  const meta = Object.fromEntries(
    Object.entries(trees).map(([slug, tree]) => {
      const { version, effectiveDate, effectiveDateLabel } = tree.meta;
      return [slug, { version, effectiveDate, effectiveDateLabel }];
    }),
  );

  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    path.join(outDir, "documents.json"),
    `${JSON.stringify(trees, null, 2)}\n`,
  );
  writeFileSync(
    path.join(outDir, "meta.json"),
    `${JSON.stringify(meta, null, 2)}\n`,
  );
  return trees;
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { content: { type: "string" }, out: { type: "string" } },
  });
  const outDir = values.out
    ? path.resolve(values.out)
    : path.join(packageRoot, "dist");
  try {
    const trees = buildDocuments({
      contentDir: values.content && path.resolve(values.content),
      outDir,
    });
    const pdfs = writePdfs(trees, { outDir });
    const slugs = Object.keys(trees);
    const typeset = pdfs.map((file) => path.basename(file, ".pdf"));
    console.log(
      `documents: ${slugs.length} built${slugs.length ? ` (${slugs.join(", ")})` : ""}, ` +
        `${typeset.length} PDFs${typeset.length ? ` (${typeset.join(", ")})` : ""}`,
    );
  } catch (error) {
    if (!(error instanceof DocumentError) && !(error instanceof TypesetError))
      throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
