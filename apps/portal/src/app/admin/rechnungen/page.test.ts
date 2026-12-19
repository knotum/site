import { expect, test, vi } from "vitest";

const { requireSession, apiFor } = vi.hoisted(() => ({
  requireSession: vi.fn(async () => {
    throw new Error("NEXT_REDIRECT");
  }),
  apiFor: vi.fn(),
}));
vi.mock("@/modules/auth/server", () => ({ requireSession, apiFor }));

import InvoicesPage from "./page";

// A3 checks the session with the admin role itself, before any region reads (Rules of the arc).
test("A3 without an admin session calls no API", async () => {
  await expect(
    InvoicesPage({ searchParams: Promise.resolve({ status: "offen" }) }),
  ).rejects.toThrow("NEXT_REDIRECT");
  expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
  expect(apiFor).not.toHaveBeenCalled();
});
