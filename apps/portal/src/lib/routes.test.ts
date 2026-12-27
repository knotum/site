import { expect, test } from "vitest";

import { landingFor } from "./routes";

test.each([
  [["admin"], "/admin/abrechnen"],
  [["tutor", "admin"], "/admin/abrechnen"],
  [["tutor"], undefined],
  [[], undefined],
])("/ sends the roles %j to %s", (roles, landing) => {
  expect(landingFor(roles)).toBe(landing);
});
