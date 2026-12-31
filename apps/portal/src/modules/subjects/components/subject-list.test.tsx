import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { subjects as copy } from "@/content/subjects";
import { SETTLE_MS } from "@/lib/list-change";

import type { SubjectRow } from "../model/subject";

const { linkSubject, unlinkSubject } = vi.hoisted(() => ({
  linkSubject: vi.fn(),
  unlinkSubject: vi.fn(),
}));
vi.mock("../server/actions", () => ({ linkSubject, unlinkSubject }));
vi.mock("@/lib/reread-page", () => ({ rereadPage: vi.fn() }));

import { SubjectList } from "./subject-list";

const parts = [
  { id: "7003", name: "Nachhilfe Mathe" },
  { id: "7006", name: "Nachhilfe Latein" },
];
const mathe: SubjectRow = {
  id: 4,
  title: "Mathe",
  partId: "7003",
  partName: "Nachhilfe Mathe",
};
const latein: SubjectRow = {
  id: 3,
  title: "Latein",
  partId: null,
  partName: null,
};

const item = (name: string) => screen.getByRole("listitem", { name });
const button = (row: string, name: string) =>
  within(item(row)).getByRole("button", { name });
const settle = () => act(() => vi.advanceTimersByTimeAsync(SETTLE_MS));
const click = (element: HTMLElement) =>
  act(async () => {
    fireEvent.click(element);
  });

beforeEach(() => {
  vi.useFakeTimers();
  linkSubject.mockReset().mockResolvedValue({});
  unlinkSubject.mockReset().mockResolvedValue({});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

test("a missing link, a part gone from sevDesk and unreadable parts each say so", () => {
  const gone = {
    ...mathe,
    id: 9,
    title: "Physik",
    partId: "7999",
    partName: null,
  };
  const { rerender } = render(
    <SubjectList rows={[latein, mathe, gone]} parts={parts} />,
  );
  expect(item("Latein").textContent).toContain(copy.marks.unlinked);
  expect(item("Mathe").textContent).toContain("Nachhilfe Mathe");
  expect(item("Physik").textContent).toContain("Artikel 7999 fehlt in sevDesk");
  // Only a linked subject can be unlinked.
  expect(
    within(item("Latein")).queryByRole("button", { name: copy.actions.unlink }),
  ).toBeNull();

  rerender(<SubjectList rows={[latein, gone]} parts={null} />);
  expect(screen.getByRole("status").textContent).toBe(copy.partsFailed);
  // Unread is not missing.
  expect(item("Physik").textContent).not.toContain("fehlt in sevDesk");
  expect(screen.queryByRole("button", { name: copy.actions.link })).toBeNull();
});

test("no part is preselected for an unlinked subject, and a linked one saves only another part", async () => {
  render(<SubjectList rows={[latein, mathe]} parts={parts} />);

  await click(button("Latein", copy.actions.link));
  expect(button("Latein", copy.actions.save)).toHaveProperty("disabled", true);
  await click(button("Mathe", copy.actions.change));
  expect(button("Mathe", copy.actions.save)).toHaveProperty("disabled", true);
  expect(linkSubject).not.toHaveBeenCalled();
});

test("a form opened on a link that has changed since closes: nobody saves over what they did not see", async () => {
  const { rerender } = render(<SubjectList rows={[mathe]} parts={parts} />);
  await click(button("Mathe", copy.actions.change));
  expect(screen.getByRole("form", { name: "Mathe" })).toBeTruthy();

  rerender(
    <SubjectList
      rows={[{ ...mathe, partId: "7006", partName: "Nachhilfe Latein" }]}
      parts={parts}
    />,
  );
  expect(screen.queryByRole("form", { name: "Mathe" })).toBeNull();

  // Nor does it come back by itself once the old link does.
  rerender(<SubjectList rows={[mathe]} parts={parts} />);
  expect(screen.queryByRole("form", { name: "Mathe" })).toBeNull();
});

test("a row sends one write at a time: its link waits for its unlink", async () => {
  const answer = Promise.withResolvers<object>();
  unlinkSubject.mockReturnValue(answer.promise);
  render(<SubjectList rows={[mathe]} parts={parts} />);
  await click(button("Mathe", copy.actions.change));
  await click(button("Mathe", copy.actions.unlink));
  await settle();
  await click(button("Mathe", copy.actions.confirmUnlink));
  expect(unlinkSubject).toHaveBeenCalledOnce();

  await act(async () => {
    fireEvent.submit(screen.getByRole("form", { name: "Mathe" }));
  });
  expect(linkSubject).not.toHaveBeenCalled();
  // React holds every later action back while one is open.
  await act(async () => answer.resolve({}));
});

test("unlinking asks first, a double click does not confirm, and a refusal shows on the row", async () => {
  unlinkSubject.mockResolvedValue({ message: copy.errors.generic });
  render(<SubjectList rows={[mathe]} parts={parts} />);

  await click(button("Mathe", copy.actions.unlink));
  expect(document.activeElement).toBe(button("Mathe", copy.actions.cancel));
  await click(button("Mathe", copy.actions.confirmUnlink));
  expect(unlinkSubject).not.toHaveBeenCalled();

  await settle();
  await click(button("Mathe", copy.actions.confirmUnlink));
  expect(unlinkSubject).toHaveBeenCalledExactlyOnceWith(4);
  expect(within(item("Mathe")).getByRole("alert").textContent).toBe(
    copy.errors.generic,
  );
});
