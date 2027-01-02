/**
 * The PDFs of the legal texts (spec `docs/specs/documents.md`, A3b): each one
 * shows its tree's text and nothing else, links only to absolute addresses
 * and to its own sections, has the same bytes on every build and names the
 * business as its author. Unlike the wording fixtures of the pages, these
 * tests stay for good.
 */
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import {
  expectedPdfLines,
  nodesIn,
  normalizePdfText,
  pdfLines,
  readPdf,
  type PdfContents,
} from "./pdf-reader.ts";
import { pdfDocuments, writePdfs } from "./pdf.ts";
import { provider } from "./provider.ts";
import { readDocuments } from "./read.ts";
import type { DocumentTree, Link } from "./schema/index.ts";

const packageRoot = path.join(import.meta.dirname, "..");
const trees = readDocuments();
const documents = pdfDocuments(trees);

/** The walker's input goes below the package (Typst's root); the PDFs go to a temporary directory. */
const scratch = () => {
  mkdirSync(path.join(packageRoot, "dist"), { recursive: true });
  return {
    outDir: mkdtempSync(path.join(tmpdir(), "documents-pdf-")),
    workDir: mkdtempSync(path.join(packageRoot, "dist", "typst-test-")),
  };
};
const scratchDirs: string[] = [];
const build = () => {
  const dirs = scratch();
  scratchDirs.push(dirs.outDir, dirs.workDir);
  writePdfs(trees, dirs);
  return dirs.outDir;
};

let outDir: string;
const pdfs = new Map<string, { bytes: Buffer; contents: PdfContents }>();

beforeAll(async () => {
  outDir = build();
  for (const tree of documents) {
    const bytes = readFileSync(path.join(outDir, `${tree.slug}.pdf`));
    pdfs.set(tree.slug, { bytes, contents: await readPdf(bytes) });
  }
  // The first run may download the pinned Typst.
}, 120_000);

afterAll(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});

const pdfOf = (slug: string) => {
  const pdf = pdfs.get(slug);
  if (!pdf) throw new Error(`no PDF of "${slug}"`);
  return pdf;
};

/** Every link of a tree, provider links included, with its kind and href. */
const linksOf = (tree: DocumentTree) =>
  nodesIn(tree.body).flatMap((node) => {
    if (node.type === "link")
      return [{ kind: node.kind as Link["kind"], href: String(node.href) }];
    if (node.type === "providerLink")
      return [{ kind: "external" as const, href: String(node.href) }];
    return [];
  });

/** A normalised text as its words, so that a failure shows the words around a difference. */
const words = (lines: readonly string[]) => normalizePdfText(lines).split(" ");

test("the command typesets the documents with a pdf target, and no other", () => {
  expect(documents.map((tree) => tree.slug).sort()).toEqual([
    "agb",
    "datenschutz",
    "widerruf",
  ]);
  expect(readdirSync(outDir).sort()).toEqual([
    "agb.pdf",
    "datenschutz.pdf",
    "widerruf.pdf",
  ]);
});

describe.each(documents.map((tree) => [tree.slug, tree] as const))(
  "%s.pdf",
  (slug, tree) => {
    test("its body shows the title block and then the tree's text, block by block, without the page head and foot", () => {
      const { contents } = pdfOf(slug);
      expect(words(pdfLines(contents, tree))).toEqual(
        words(expectedPdfLines(tree)),
      );
    });

    test("every link goes to an https:, mailto: or tel: address or to a section of the PDF itself", () => {
      const { links } = pdfOf(slug).contents;
      const expected = linksOf(tree);
      expect(links.length).toBeGreaterThanOrEqual(expected.length);
      for (const link of links) {
        if (link.internal) expect(link.uri).toBeUndefined();
        else expect(link.uri).toMatch(/^(?:https:\/\/|mailto:|tel:)/);
      }
      // A route resolves against the site; a phone number loses its spaces, which a tel: URI does not have.
      const uris = expected.flatMap(({ kind, href }) => {
        if (kind === "anchor") return [];
        if (kind === "route")
          return [`https://nachhilfe.leonweimann.de${href}`];
        if (kind === "tel") return [href.replaceAll(" ", "")];
        return [href];
      });
      expect(new Set(links.flatMap((link) => link.uri ?? []))).toEqual(
        new Set(uris),
      );
      expect(links.some((link) => link.internal)).toBe(
        expected.some(({ kind }) => kind === "anchor"),
      );
    });

    test("every link to a section goes to that section's heading, by its id", () => {
      const { links, pageLines } = pdfOf(slug).contents;
      const internal = links.filter((link) => link.internal);
      // A link that wraps over a line end gives one annotation per line, and a section may be linked more than once.
      expect(new Set(internal.map((link) => link.dest))).toEqual(
        new Set(
          linksOf(tree).flatMap(({ kind, href }) =>
            kind === "anchor" ? [href.slice(1)] : [],
          ),
        ),
      );
      const headings = new Map(
        nodesIn(tree.body).flatMap((node) =>
          node.type === "section"
            ? [[String(node.id), String(node.heading)] as const]
            : [],
        ),
      );
      for (const { dest, destPage } of internal) {
        const heading = headings.get(String(dest));
        expect(heading, `a section with the id "${dest}"`).toBeDefined();
        expect(destPage, `the page of "${dest}"`).toBeDefined();
        expect(
          normalizePdfText(pageLines[(destPage ?? 0) - 1] ?? []),
          `"${dest}" on page ${destPage}`,
        ).toContain(normalizePdfText([heading ?? ""]));
      }
    });

    test("its metadata names the title and the business as author, dates it on the effective date and says nothing about AI", () => {
      const { info, xmp } = pdfOf(slug).contents;
      expect(info.Title).toBe(tree.meta.title.replaceAll("\u00AD", ""));
      expect(info.Author).toBe(provider.businessName);
      expect(info.Language).toBe("de-DE");
      expect(info.Creator).toMatch(/^Typst \d+\.\d+\.\d+$/);
      expect(String(info.CreationDate)).toMatch(
        new RegExp(`^D:${tree.meta.effectiveDate.replaceAll("-", "")}`),
      );
      expect(xmp).toContain(`<rdf:li>${provider.businessName}</rdf:li>`);
      expect(`${JSON.stringify(info)}\n${xmp}`).not.toMatch(
        /\b(?:AI|KI|Claude|Anthropic|OpenAI|GPT|ChatGPT|Copilot|Gemini|LLM|generated)\b/i,
      );
    });
  },
);

test.each([
  ["agb", "2. Januar 2027"],
  ["widerruf", "Juli 2026"],
  ["datenschutz", "Juli 2026"],
])("%s.pdf identifies its own edition", (slug, date) => {
  expect(pdfOf(slug).contents.lines).toContain(`Stand: ${date}`);
});

test("two builds give the same bytes", () => {
  const again = build();
  for (const tree of documents) {
    const first = pdfOf(tree.slug).bytes;
    const second = readFileSync(path.join(again, `${tree.slug}.pdf`));
    expect(second.equals(first), tree.slug).toBe(true);
  }
}, 60_000);
