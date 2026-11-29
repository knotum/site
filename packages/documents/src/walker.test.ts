/**
 * The Typst walker (`typst/nodes.typ`, spec `docs/specs/documents.md` E-04):
 * like the React map, it draws every node type of the registry, and a type it
 * does not know stops the build. A synthetic document with every type and
 * every link kind compiles and shows its text; a paragraph's sentences stay
 * in one line, while a break and each line of the contact address end one. A
 * panel breaks between its parts, never inside one.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";

import { parse } from "./parse/fixtures.ts";
import {
  expectedPdfLines,
  nodesIn,
  normalizePdfText,
  pdfLines,
  readPdf,
  type PdfContents,
} from "./pdf-reader.ts";
import { runTypst, typesetDocument, TYPST_ROOT } from "./pdf.ts";
import { nodeTypes, type DocumentTree } from "./schema/index.ts";

const packageRoot = path.join(import.meta.dirname, "..");

/** One node of every registered type and one link of every kind; synthetic text only. */
const fixture = parse(`Vorab ein Satz.

## Erster Abschnitt :anchor{#erster}

Ein erster Satz.
Ein zweiter Satz.

Ein Satz mit [einem Link](/preise), mit :ref[zweiter], mit :mailto[provider.email] und mit :tel[provider.phone].

Zeile eins\\
Zeile zwei

**Fett gesetzt.**

- ein Punkt
- ein zweiter

:::legal-basis

Art. 6 Abs. 1 lit. b DSGVO.

:::

::provider-link[Datenschutzerklärung des Beispiels]{href="https://example.org/privacy"}

:::link-list

- [Beispiel A](https://example.org/a)
- [Beispiel B](https://example.org/b)

:::

::::detail-grid

:::detail-list[Angaben]

- Datum
- Uhrzeit

:::

:::detail-list[Zweck]

- Betrieb

:::

::::

:::entry

Ein Eintrag.

:::

::contact-address

## Zweiter Abschnitt :anchor{#zweiter}

::::::group[Eine Gruppe]

:::::panel

::::subsection[Ein Formular]

:::form

::form-line[An :value[provider.businessName]:]
::field[Name (\\*)]
::signature[Unterschrift]
::field[Datum]
::form-note[(\\*) Streichen.]

:::

::::

:::::

::::::
`);

/** Every node type in a tree, and every link kind. */
function inventory(tree: DocumentTree) {
  const nodes = nodesIn(tree.body);
  return {
    types: new Set(nodes.map((node) => node.type)),
    kinds: new Set(
      nodes.flatMap((node) =>
        node.type === "link" ? [String(node.kind)] : [],
      ),
    ),
  };
}

let outDir: string;
let workDir: string;
let contents: PdfContents;

beforeAll(async () => {
  mkdirSync(path.join(packageRoot, "dist"), { recursive: true });
  outDir = mkdtempSync(path.join(tmpdir(), "documents-walker-"));
  workDir = mkdtempSync(path.join(packageRoot, "dist", "typst-test-"));
  typesetDocument(fixture, path.join(outDir, "fixture.pdf"), "pdf", {
    workDir,
  });
  contents = await readPdf(readFileSync(path.join(outDir, "fixture.pdf")));
  // The first run may download the pinned Typst.
}, 120_000);

afterAll(() => {
  rmSync(outDir, { recursive: true, force: true });
  rmSync(workDir, { recursive: true, force: true });
});

test("the walker has a Typst function for every registered node type, and for no other", () => {
  const result = runTypst(
    ["eval", ...TYPST_ROOT, "query(<keys>).first().value", "--in", "-"],
    '#import "/typst/nodes.typ": nodes\n#metadata(nodes.keys()) <keys>\n',
  );
  expect(result.stderr).toBe("");
  expect((JSON.parse(result.stdout) as string[]).sort()).toEqual(
    [...nodeTypes].sort(),
  );
});

test("the fixture holds one node of every registered type and one link of every kind", () => {
  const { types, kinds } = inventory(fixture);
  expect([...types].sort()).toEqual([...nodeTypes].sort());
  expect([...kinds].sort()).toEqual([
    "anchor",
    "external",
    "mailto",
    "route",
    "tel",
  ]);
});

test("the fixture compiles as a PDF that shows its title block and its text", () => {
  expect(contents.pages).toBeGreaterThanOrEqual(1);
  expect(normalizePdfText(pdfLines(contents, fixture))).toBe(
    normalizePdfText(expectedPdfLines(fixture)),
  );
});

test("a paragraph of two sentences comes out as one line: the source's line end is no line end in the PDF", () => {
  expect(contents.lines).toContain("Ein erster Satz. Ein zweiter Satz.");
});

test("a break and the contact address's lines end lines in the PDF", () => {
  expect(contents.lines).toEqual(
    expect.arrayContaining(["Zeile eins", "Zeile zwei"]),
  );
  const address = nodesIn(fixture.body).find(
    (node) => node.type === "contactAddress",
  );
  if (address?.type !== "contactAddress") throw new Error("no contact address");
  expect(contents.lines).toEqual(
    expect.arrayContaining([...(address.lines as string[])]),
  );
});

test("a panel breaks between its parts and never inside one", async () => {
  // Three parts of 14 one-line paragraphs each: two fit on no page together, so the panel has to break.
  const part = (n: number) =>
    `::::subsection[Teil ${n}]\n\n${Array.from(
      { length: 14 },
      (_, i) => `Teil ${n}, Absatz ${i + 1}: ein Satz als Füllung.`,
    ).join("\n\n")}\n\n::::`;
  const tree = parse(
    `:::::panel\n\n${[1, 2, 3].map(part).join("\n\n")}\n\n:::::\n`,
  );
  const file = path.join(outDir, "panel.pdf");
  typesetDocument(tree, file, "pdf", { workDir });
  const pages = (await readPdf(readFileSync(file))).pageLines;

  const pageOf = (line: string) =>
    pages.findIndex((lines) => lines.includes(line)) + 1;
  for (const n of [1, 2, 3]) {
    const first = pageOf(`Teil ${n}, Absatz 1: ein Satz als Füllung.`);
    expect(first, `part ${n}`).toBeGreaterThan(0);
    expect(
      pageOf(`Teil ${n}, Absatz 14: ein Satz als Füllung.`),
      `part ${n}`,
    ).toBe(first);
  }
  // The panel starts right below the title block: it does not move to the next page as a whole.
  expect(pageOf("Teil 1, Absatz 1: ein Satz als Füllung.")).toBe(1);
  expect(pages.length).toBeGreaterThan(1);
});

test("a node type the walker does not know stops the build with its name", () => {
  const unknown = structuredClone(fixture) as DocumentTree;
  const section = unknown.body.find((block) => block.type === "section");
  if (section?.type !== "section") throw new Error("no section");
  (section.children as unknown[]).push({ type: "table", rows: [] });

  expect(() =>
    typesetDocument(unknown, path.join(outDir, "unknown.pdf"), "pdf", {
      workDir,
    }),
  ).toThrow(/the node type "table" has no Typst function/);
});
