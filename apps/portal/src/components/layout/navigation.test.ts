import { expect, test } from "vitest";

import { isCurrent, navigationEntries, visibleEntries } from "./navigation";

test("the model holds the mockups' seven entries; only goal 1's are rendered", () => {
  expect(navigationEntries.map(({ label }) => label)).toEqual([
    "Heute",
    "Kalender",
    "Schüler",
    "Anmeldungen",
    "Abrechnen",
    "Rechnungen",
    "Übersicht",
  ]);
  expect(visibleEntries().map(({ label, route }) => [label, route])).toEqual([
    ["Abrechnen", "/admin/abrechnen"],
    ["Rechnungen", "/admin/rechnungen"],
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
