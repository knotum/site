/**
 * /agb shows the AGB tree (spec `docs/specs/documents.md`, A1b): the text of
 * the page's `<article>` is the text of `getDocument("agb")`, block by block,
 * so the renderer neither drops nor adds a word.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { documentTextLines, getDocument } from "@knotum/documents";
import { visibleTextLines } from "@/test/visible-text";

import AgbPage from "./page";

const agb = getDocument("agb");
const article = () => {
  const found = new DOMParser()
    .parseFromString(renderToStaticMarkup(<AgbPage />), "text/html")
    .querySelector("article");
  if (!found) throw new Error("/agb renders no <article>");
  return found;
};

test("the article of /agb shows the AGB's text, block by block", () => {
  expect(visibleTextLines(article().outerHTML)).toEqual(
    documentTextLines(agb.body),
  );
});

test("the hero title keeps its soft hyphen, so a phone breaks it as Geschäfts-/bedingungen", () => {
  const h1 = new DOMParser()
    .parseFromString(renderToStaticMarkup(<AgbPage />), "text/html")
    .querySelector("h1");
  expect(h1?.textContent).toBe("Allgemeine Geschäfts\u00ADbedingungen");
});
