/**
 * The document PDFs (spec `docs/specs/documents.md`, A3b): every document with
 * a `pdf` target, typeset by `typst/document.typ` with the print kit as
 * PDF/A-2a and PDF/UA-1 (E-07, E-09), through the kit's pinned and verified
 * Typst runner (E-05, E-06).
 *
 *   pnpm documents:pdf [--out <dir>] [--png]
 *
 * `--out` defaults to `dist/` (gitignored), where the documents build
 * (`build.ts`) writes them as well. `--png` also writes every page as
 * `<slug>-<page>.png` at 144 ppi, for the page review. A relative `--out`
 * counts from the directory pnpm starts the command in (`INIT_CWD`): the
 * repository root for `pnpm documents:pdf`.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { DocumentError } from "./parse/index.ts";
import { brand, domains, provider } from "./provider.ts";
import { readDocuments } from "./read.ts";
import type { DocumentTree } from "./schema/index.ts";

const packageRoot = path.join(import.meta.dirname, "..");

/**
 * The print kit as the package's dependency. Typst's root is this package
 * (`--root`), and its `node_modules` link to the kit lies inside it (E-07).
 */
const KIT = "node_modules/@skillsite/print-kit";

/** The walker, relative to the package. */
const DOCUMENT = "typst/document.typ";

/** What the letterhead prints besides the tree (E-12). */
export interface Letterhead {
  /** The name in the lockup and the footer. */
  brand: string;
  /** The line below the name in the lockup. */
  tagline: string;
  /** The footer's domain; `route` links resolve against `https://<domain>`. */
  domain: string;
  /** The PDF's author. */
  author: string;
}

export const letterhead: Letterhead = {
  brand: brand.name,
  tagline: brand.tagline,
  domain: domains.site,
  author: provider.businessName,
};

/** The resolution of the page previews. */
export const PNG_PPI = 144;

/** Where the walker's input goes; inside the package, as Typst reads files below its root only. */
export const defaultWorkDir = path.join(packageRoot, "dist", "typst");

/** The PDF of a document, or its pages as PNG files. */
export type Format = "pdf" | "png";

export interface TypesetOptions {
  /** The directory for the input JSON, inside the package (default `dist/typst/`). */
  workDir?: string;
  letterhead?: Letterhead;
}

/** A document Typst could not typeset; the command line prints its message without a stack. */
export class TypesetError extends Error {
  override name = "TypesetError";
}

export interface TypstResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the print kit's Typst runner in the package directory, with `stdin` as its input. */
export function runTypst(args: readonly string[], stdin?: string): TypstResult {
  const result = spawnSync(
    process.execPath,
    [path.join(packageRoot, KIT, "bin", "typst.mjs"), ...args],
    { cwd: packageRoot, encoding: "utf8", input: stdin },
  );
  if (result.error) throw result.error;
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

/** The arguments every Typst run of a document takes: the package as root, the kit's fonts only (E-07). */
export const TYPST_ROOT = [
  "--root",
  ".",
  "--font-path",
  `${KIT}/fonts`,
  "--ignore-system-fonts",
];

/** A path inside the package as Typst addresses it: from the root, with a leading slash. */
function rootPath(file: string): string {
  const relative = path.relative(packageRoot, file);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(
      `${file} is outside ${packageRoot}, where Typst cannot read it`,
    );
  }
  return `/${relative.split(path.sep).join("/")}`;
}

/** The walker's input: the tree as the build writes it, and the letterhead (`typst/document.typ`). */
export function typstInput(tree: DocumentTree, data: Letterhead = letterhead) {
  return { document: tree, letterhead: data };
}

/**
 * Typesets one tree into `output`: a PDF file, or for `png` a file name with
 * Typst's page placeholder (`agb-{0p}.png`). Throws with Typst's message when
 * the compile fails or warns.
 */
export function typesetDocument(
  tree: DocumentTree,
  output: string,
  format: Format,
  { workDir = defaultWorkDir, letterhead: data }: TypesetOptions = {},
): void {
  mkdirSync(workDir, { recursive: true });
  const input = path.join(workDir, `${tree.slug}.json`);
  writeFileSync(input, `${JSON.stringify(typstInput(tree, data))}\n`);

  const result = runTypst([
    "compile",
    ...TYPST_ROOT,
    "--input",
    `doc=${rootPath(input)}`,
    ...(format === "pdf"
      ? ["--pdf-standard", "a-2a,ua-1"]
      : ["--format", "png", "--ppi", String(PNG_PPI)]),
    DOCUMENT,
    output,
  ]);
  // A warning fails as well: a missing font or a failed export check is no PDF to send out.
  if (result.status !== 0 || result.stderr.trim() !== "") {
    throw new TypesetError(
      `typst could not typeset "${tree.slug}" (exit ${result.status}):\n${result.stderr.trim()}`,
    );
  }
}

/** The documents a PDF is made of: every tree with a `pdf` target. */
export function pdfDocuments(
  trees: Readonly<Record<string, DocumentTree>>,
): DocumentTree[] {
  return Object.values(trees).filter((tree) =>
    tree.meta.targets.includes("pdf"),
  );
}

export interface WriteOptions extends TypesetOptions {
  outDir: string;
  /** Also writes every page as `<slug>-<page>.png`. */
  png?: boolean;
}

/** Writes `<slug>.pdf` (and with `png` its pages) for every tree with a `pdf` target; returns the files. */
export function writePdfs(
  trees: Readonly<Record<string, DocumentTree>>,
  { outDir, png = false, ...options }: WriteOptions,
): string[] {
  mkdirSync(outDir, { recursive: true });
  const written: string[] = [];
  for (const tree of pdfDocuments(trees)) {
    const pdf = path.join(outDir, `${tree.slug}.pdf`);
    typesetDocument(tree, pdf, "pdf", options);
    written.push(pdf);
    if (!png) continue;

    // A previous run may have written more pages of this document.
    const page = new RegExp(`^${tree.slug}-\\d+\\.png$`);
    const pages = () => readdirSync(outDir).filter((name) => page.test(name));
    for (const name of pages()) rmSync(path.join(outDir, name));
    typesetDocument(
      tree,
      path.join(outDir, `${tree.slug}-{0p}.png`),
      "png",
      options,
    );
    written.push(
      ...pages()
        .sort()
        .map((name) => path.join(outDir, name)),
    );
  }
  return written;
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { out: { type: "string" }, png: { type: "boolean" } },
  });
  // pnpm runs the script in the package directory; INIT_CWD is where pnpm started it.
  const startDir = process.env.INIT_CWD ?? process.cwd();
  const outDir = values.out
    ? path.resolve(startDir, values.out)
    : path.join(packageRoot, "dist");
  try {
    const files = writePdfs(readDocuments(), {
      outDir,
      png: values.png ?? false,
    });
    const pdfs = files.filter((file) => file.endsWith(".pdf"));
    console.log(
      `documents: ${pdfs.length} PDFs (${pdfs.map((file) => path.basename(file, ".pdf")).join(", ")})` +
        `${values.png ? ` and ${files.length - pdfs.length} pages as PNG` : ""} in ${outDir}`,
    );
  } catch (error) {
    if (!(error instanceof DocumentError) && !(error instanceof TypesetError))
      throw error;
    console.error(error.message);
    process.exitCode = 1;
  }
}
