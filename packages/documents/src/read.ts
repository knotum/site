/**
 * Reads the content directory: `content/*.md` with `content/partials/*.md`,
 * parsed into every document's tree. The build (`build.ts`) and the PDF
 * command (`pdf.ts`) both start here.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { parseDocuments, slugOf, type SourceFile } from "./parse/index.ts";
import type { DocumentTree } from "./schema/index.ts";

const packageRoot = path.join(import.meta.dirname, "..");

/** The `.md` files of a directory, named relative to the content directory's parent ("content/agb.md"). */
function markdownFiles(dir: string, base: string): SourceFile[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name)
    .sort()
    .map((name) => {
      const absolute = path.join(dir, name);
      return {
        file: path.relative(base, absolute).split(path.sep).join("/"),
        source: readFileSync(absolute, "utf8"),
      };
    });
}

/** The content directory every command reads by default. */
export const defaultContentDir = path.join(packageRoot, "content");

/** Parses the content directory into every document's tree, keyed by slug. */
export function readDocuments(
  contentDir: string = defaultContentDir,
): Record<string, DocumentTree> {
  if (!existsSync(contentDir)) {
    throw new Error(`no content directory at ${contentDir}`);
  }
  const base = path.dirname(contentDir);
  const documents = markdownFiles(contentDir, base);
  const partials = new Map(
    markdownFiles(path.join(contentDir, "partials"), base).map((file) => [
      slugOf(file.file),
      file,
    ]),
  );
  return parseDocuments(documents, partials);
}
