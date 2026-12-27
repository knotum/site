import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { Pager } from "./pager";

afterEach(cleanup);

const labels = {
  navigation: "Seiten",
  previous: "Vorherige Seite",
  next: "Nächste Seite",
  page: (page: number) => `Seite ${page}`,
  range: ({ from, to, total }: { from: number; to: number; total: number }) =>
    `${from}–${to} von ${total}`,
};

function renderPager(page: number, total: number) {
  return render(
    <Pager
      page={page}
      pageSize={50}
      total={total}
      href={(n) => `/rechnungen?seite=${n}`}
      labels={labels}
    />,
  );
}

test.each([
  {
    title: "the first page: no previous, three pages, a gap, the last",
    page: 1,
    total: 312,
    range: "1–50 von 312",
    pages: "1 2 3 … 7",
    previous: null,
    next: "/rechnungen?seite=2",
  },
  {
    title: "a middle page with a gap on each side",
    page: 6,
    total: 600,
    range: "251–300 von 600",
    pages: "1 … 5 6 7 … 12",
    previous: "/rechnungen?seite=5",
    next: "/rechnungen?seite=7",
  },
  {
    title: "a gap of one page shows that page",
    page: 4,
    total: 312,
    range: "151–200 von 312",
    pages: "1 2 3 4 5 6 7",
    previous: "/rechnungen?seite=3",
    next: "/rechnungen?seite=5",
  },
  {
    title: "the last page: a short range, no next",
    page: 7,
    total: 312,
    range: "301–312 von 312",
    pages: "1 … 5 6 7",
    previous: "/rechnungen?seite=6",
    next: null,
  },
  {
    title: "a page that is not a number counts as page 1",
    page: Number.NaN,
    current: 1,
    total: 312,
    range: "1–50 von 312",
    pages: "1 2 3 … 7",
    previous: null,
    next: "/rechnungen?seite=2",
  },
  {
    title: "a page that is not a whole number counts as page 1",
    page: 2.5,
    current: 1,
    total: 312,
    range: "1–50 von 312",
    pages: "1 2 3 … 7",
    previous: null,
    next: "/rechnungen?seite=2",
  },
])(
  "$title",
  ({ page, current = page, total, range, pages, previous, next }) => {
    const { container } = renderPager(page, total);
    expect(screen.getByText(range)).toBeTruthy();
    expect(
      [...container.querySelectorAll("li")]
        .map((item) => item.textContent)
        .filter(Boolean)
        .join(" "),
    ).toBe(pages);
    expect(
      screen.getByRole("link", { current: "page" }).getAttribute("href"),
    ).toBe(`/rechnungen?seite=${current}`);
    expect(
      screen
        .queryByRole("link", { name: "Vorherige Seite" })
        ?.getAttribute("href") ?? null,
    ).toBe(previous);
    expect(
      screen
        .queryByRole("link", { name: "Nächste Seite" })
        ?.getAttribute("href") ?? null,
    ).toBe(next);
  },
);

test("a list that fits one page shows its range and no page links", () => {
  renderPager(1, 12);
  expect(screen.getByText("1–12 von 12")).toBeTruthy();
  expect(screen.queryAllByRole("link")).toHaveLength(0);
});
