/**
 * Reads a PDF back for the tests: its body text line by line, its link
 * annotations and its metadata, with `unpdf` (a dev dependency: test code
 * only). The tree-equals-PDF test (spec `docs/specs/documents.md`, A3b)
 * compares the body text with a tree's text (`expectedPdfLines`), both
 * normalised by `normalizePdfText`.
 */
import { getDocumentProxy } from "unpdf";

import type { BodyBlock, DocumentTree } from "./schema/index.ts";
import { documentTextLines } from "./text.ts";

/** Millimetres in PDF points. */
const MM = 72 / 25.4;

/**
 * The print kit's page margins (`packages/print-kit/src/page.typ`): the head
 * lies in the top margin, the footer in the bottom one. What lies between is
 * the body; the rest is page chrome.
 */
const MARGIN = { top: 30 * MM, bottom: 22 * MM };

/**
 * A link annotation: its URI, or an internal destination. Typst writes a
 * named destination for each label a link goes to, so an internal link
 * carries the label's name (`dest`) and the page that name resolves to
 * (`destPage`, from 1). An explicit destination (a page and a position) has
 * no name.
 */
export interface PdfLink {
  uri?: string;
  internal: boolean;
  dest?: string;
  destPage?: number;
}

export interface PdfContents {
  pages: number;
  /** The body's text, one entry per extracted line, page after page, without the head and the footer. */
  lines: string[];
  /** The same lines, page by page: `pageLines[0]` is page 1. */
  pageLines: string[][];
  links: PdfLink[];
  /** The document information dictionary. */
  info: Record<string, unknown>;
  /** The XMP metadata, as written. */
  xmp: string;
}

interface TextItem {
  str: string;
  hasEOL: boolean;
  transform: number[];
}

interface LinkAnnotation {
  subtype: string;
  unsafeUrl?: string;
  dest?: unknown;
}

/** A page's extracted text as its non-empty lines. */
const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");

export async function readPdf(bytes: Uint8Array): Promise<PdfContents> {
  // pdf.js takes the buffer over; hand it a copy.
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  /** The page (from 1) a named destination resolves to. */
  const pageOf = async (name: string) => {
    const [ref] = ((await pdf.getDestination(name)) ?? []) as unknown[];
    if (ref === undefined || ref === null || typeof ref !== "object") {
      return undefined;
    }
    return (await pdf.getPageIndex(ref as never)) + 1;
  };
  try {
    const pageTexts: string[] = [];
    const links: PdfLink[] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const [, bottom, , top] = page.view as [number, number, number, number];
      const content = await page.getTextContent();
      // pdf.js gives a line end as `hasEOL` on the item before the next line's text, with that line's position.
      pageTexts.push(
        (content.items as TextItem[])
          .filter((item) => {
            const baseline = item.transform[5] ?? 0;
            return (
              baseline > bottom + MARGIN.bottom && baseline < top - MARGIN.top
            );
          })
          .map((item) => item.str + (item.hasEOL ? "\n" : ""))
          .join(""),
      );
      for (const annotation of (await page.getAnnotations()) as LinkAnnotation[]) {
        if (annotation.subtype !== "Link") continue;
        const internal =
          annotation.dest !== undefined && annotation.dest !== null;
        const dest =
          typeof annotation.dest === "string" ? annotation.dest : undefined;
        links.push({
          uri: annotation.unsafeUrl,
          internal,
          dest,
          destPage: dest === undefined ? undefined : await pageOf(dest),
        });
      }
    }
    const { info, metadata } = await pdf.getMetadata();
    return {
      pages: pdf.numPages,
      lines: pageTexts.flatMap(linesOf),
      pageLines: pageTexts.map(linesOf),
      links,
      info: info as Record<string, unknown>,
      xmp: (metadata as { getRaw(): string } | null)?.getRaw() ?? "",
    };
  } finally {
    await pdf.loadingTask.destroy();
  }
}

/**
 * The normalisation both sides of tree-equals-PDF get (spec A3b): U+00AD is
 * dropped, a hyphen or a slash followed by whitespace loses the whitespace,
 * and every other run of whitespace becomes one space. A line may end after a
 * hyphen or a slash without a space ("Online-" / "Terminbuchung",
 * "WhatsApp/" / "Meta"), and the extracted text cannot tell that line end
 * from a space that the line end took.
 */
export function normalizePdfText(lines: readonly string[]): string {
  return lines
    .join("\n")
    .replaceAll("\u00AD", "")
    .replace(/([-/])\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

// --- The tree's side ---

/** A caps label as the print kit sets it (`upper`): the title block's eyebrow and a group's title. */
const caps = (text: string) => text.toLocaleUpperCase("de-DE");

/** Every node in a tree (an object with a `type`), depth first. */
export function nodesIn(
  value: unknown,
): Array<{ type: string } & Record<string, unknown>> {
  if (Array.isArray(value)) return value.flatMap(nodesIn);
  if (value === null || typeof value !== "object") return [];
  const node = value as Record<string, unknown>;
  const own =
    typeof node.type === "string"
      ? [node as { type: string } & Record<string, unknown>]
      : [];
  return [...own, ...Object.values(node).flatMap(nodesIn)];
}

/** The caps labels of a tree: its eyebrow (`badge`) and every group title, as the PDF shows them. */
function capsLabels(tree: DocumentTree): string[] {
  const groupTitles = nodesIn(tree.body).flatMap((node) =>
    node.type === "group" ? [String(node.title)] : [],
  );
  return [tree.meta.badge, ...groupTitles]
    .filter((label) => label !== undefined)
    .map(caps);
}

/**
 * The lines the body of a tree's PDF shows: the title block (eyebrow, title,
 * lead, "Stand: <label>"), then the tree's text (`documentTextLines`), with
 * the group titles in capitals as the print kit sets them.
 */
export function expectedPdfLines(tree: DocumentTree): string[] {
  const { meta } = tree;
  const body: BodyBlock[] = structuredClone(tree.body);
  for (const node of nodesIn(body)) {
    if (node.type === "group") node.title = caps(String(node.title));
  }
  return [
    ...(meta.badge === undefined ? [] : [caps(meta.badge)]),
    meta.title,
    ...(meta.lead === undefined ? [] : [meta.lead]),
    `${tree.labels.effectiveDate}: ${meta.effectiveDateLabel}`,
    ...documentTextLines(body),
  ];
}

/**
 * The body lines of a tree's PDF, as `readPdf` extracts them. The caps labels
 * are letter-spaced, which pdf.js reads as spaces between the letters
 * ("N AC H H I L F E"): a line that equals one of the tree's caps labels once
 * every space is gone is taken as that label. Its letters are still compared,
 * the spaces between its words are not.
 */
export function pdfLines(contents: PdfContents, tree: DocumentTree): string[] {
  const labels = new Map(
    capsLabels(tree).map((label) => [label.replace(/\s/g, ""), label]),
  );
  return contents.lines.map(
    (line) => labels.get(line.replace(/\s/g, "")) ?? line,
  );
}
