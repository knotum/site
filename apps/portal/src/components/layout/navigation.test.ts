import { expect, test } from "vitest";

import { isCurrent, visibleEntries } from "./navigation";

test("only goal 1's entries are rendered", () => {
  expect(visibleEntries().map(({ label, route }) => [label, route])).toEqual([
    ["Abrechnen", "/admin/abrechnen"],
    ["Rechnungen", "/admin/rechnungen"],
    ["Fächer", "/admin/faecher"],
  ]);
  expect(visibleEntries([])).toEqual([]);
});

test.each([
  ["/admin/abrechnen", "/admin/abrechnen", true],
  ["/admin/rechnungen/42", "/admin/rechnungen", true],
  ["/admin/rechnungen-alt", "/admin/rechnungen", false],
  ["/admin/abrechnen", "/admin/rechnungen", false],
])("%s is the page of %s: %s", (pathname, route, expected) => {
  expect(isCurrent(route, pathname)).toBe(expected);
});
