import { expect, test, vi } from "vitest";

const { requireSession, apiFor } = vi.hoisted(() => ({
  requireSession: vi.fn(async () => {
    throw new Error("NEXT_REDIRECT");
  }),
  apiFor: vi.fn(),
}));
vi.mock("@/modules/auth/server", () => ({ requireSession, apiFor }));

import InvoicesPage from "./page";

// A3 checks the session with the admin role itself, before any region reads (Rules of the arc): the list and the
// detail's aside alike.
test.each([
  ["the list", { status: "offen" }],
  ["an invoice's detail", { rechnung: "00000000-0000-4000-8000-000000010001" }],
])(
  "A3 refuses a visitor without an admin session before it reads %s",
  async (_name, params) => {
    await expect(
      InvoicesPage({ searchParams: Promise.resolve(params) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(requireSession).toHaveBeenCalledWith({ role: "admin" });
    expect(apiFor).not.toHaveBeenCalled();
  },
);
