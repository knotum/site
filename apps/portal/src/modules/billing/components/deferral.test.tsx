import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

import { billing } from "@/content/billing";
import { holdWrites } from "@/lib/list-change";

import type { DeferralOffer, DeferralView } from "../model/deferral";

const copy = billing.deferral;

const { sent, answer, rereadPage } = vi.hoisted(() => ({
  /** Every deferral write the browser sent: the action and its arguments. */
  sent: [] as unknown[][],
  /** The next answer; a promise holds it open, as a slow API would; `lost` never arrives. */
  answer: { current: undefined as unknown },
  rereadPage: vi.fn(async () => {}),
}));

vi.mock("@/lib/reread-page", () => ({ rereadPage }));
vi.mock("../server/actions", () => {
  const reply = async () => {
    const view = await answer.current;
    if (view === "lost") throw new TypeError("Failed to fetch");
    return view as DeferralView;
  };
  return {
    deferBlock: (...args: unknown[]) => (
      sent.push(["defer", ...args]),
      reply()
    ),
    releaseBlock: (...args: unknown[]) => (
      sent.push(["release", ...args]),
      reply()
    ),
  };
});

import { DeferButton, ReleaseButton } from "./deferral";
import { useWrite } from "./write";
import { releaseBlock } from "../server/actions";

beforeAll(() => {
  // jsdom lacks the layout APIs Radix calls.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  // A block that leaves holds writes back for a moment; the next test starts after it.
  cleanup();
  vi.useFakeTimers();
  holdWrites();
  vi.runAllTimers();
  vi.useRealTimers();
  sent.length = 0;
  rereadPage.mockClear();
});

const PARTY = "00000000-0000-4000-8000-000000000602";
/** The server's offer; "Nächster Termin" carries the API's day, which nothing on the page could compute. */
const offer: DeferralOffer = {
  partyId: PARTY,
  options: [
    { choice: "nextLesson", until: "2027-01-04", day: "Mo., 04.01." },
    { choice: "endOfWeek", until: "2026-12-13", day: "So., 13.12." },
    { choice: "endOfMonth", until: "2026-12-31", day: "Do., 31.12." },
  ],
  earliest: "2026-12-09",
};

const heading = (
  <h2 id="ready" tabIndex={-1}>
    Bereit
  </h2>
);

/** Renders `control` under "Bereit"; `leave()` takes it away, as reading the page again does once its block left. */
function mount(control: React.ReactNode) {
  const { rerender } = render(
    <>
      {heading}
      {control}
    </>,
  );
  return { leave: () => rerender(heading) };
}

function openPopover() {
  const mounted = mount(<DeferButton offer={offer} fallbackFocusId="ready" />);
  fireEvent.click(screen.getByRole("button", { name: copy.button }));
  return {
    ...mounted,
    popover: screen.getByRole("dialog", { name: copy.label }),
  };
}

const pickDate = (day: string) => {
  fireEvent.change(screen.getByLabelText(copy.date), {
    target: { value: day },
  });
  fireEvent.click(screen.getByRole("button", { name: copy.dateSubmit }));
};

// Each choice sends the day the server offered, as it came: "Nächster Termin" the API's `until_next_lesson`.
test.each([
  [copy.choices.nextLesson, "2027-01-04"],
  [copy.choices.endOfWeek, "2026-12-13"],
  [copy.choices.endOfMonth, "2026-12-31"],
  [copy.date, "2026-12-20"],
])("“%s” defers until %s", async (choice, until) => {
  answer.current = { status: "done" };
  openPopover();
  if (choice === copy.date) pickDate(until);
  else
    fireEvent.click(screen.getByRole("button", { name: new RegExp(choice) }));
  await waitFor(() => expect(sent).toEqual([["defer", PARTY, until]]));
});

test("the popover focuses its choices, none of them, a double click defers once, a refusal stays in it", async () => {
  let reply!: (view: DeferralView) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  const { popover } = openPopover();
  const first = screen.getByRole("button", {
    name: new RegExp(copy.choices.nextLesson),
  });
  // A second or held Enter from opening it must not press the first choice.
  expect(document.activeElement).toBe(first.closest("ul"));
  expect(screen.getByLabelText(copy.date).getAttribute("min")).toBe(
    offer.earliest,
  );

  fireEvent.click(first);
  fireEvent.click(first);
  expect(screen.getByRole("status").textContent).toContain(copy.deferring);
  expect(first.getAttribute("aria-disabled")).toBe("true");
  expect(screen.getByLabelText(copy.date)).toHaveProperty("readOnly", true);
  // The answer is there, React has not drawn it yet: no other choice defers a second time.
  const last = screen.getByRole("button", {
    name: new RegExp(copy.choices.endOfMonth),
  });
  await act(async () => {
    reply({ status: "refused", message: copy.errors.party_not_found! });
    for (let i = 0; i < 9; i++) await Promise.resolve();
    last.click();
  });
  // Its message may have moved the choices: a second click still sends nothing.
  fireEvent.click(last);
  expect(sent).toHaveLength(1);
  expect(popover.isConnected).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain(
    copy.errors.party_not_found!,
  );
  // Closed and opened again, the popover does not announce the old refusal.
  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: copy.button }));
  expect(screen.getByRole("alert").textContent).toBe("");
  // The refused deferral is over: the next choice goes out.
  answer.current = { status: "done" };
  const again = screen.getByRole("button", {
    name: new RegExp(copy.choices.endOfMonth),
  });
  await waitFor(() => expect(again.getAttribute("aria-disabled")).toBeNull());
  fireEvent.click(again);
  await waitFor(() => expect(sent).toHaveLength(2));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

// A2's buttons also check `busy`; this one leaves it all to the write's own guard (`write.tsx`).
test("a write drops a click until its answer is on screen, then takes the next one", async () => {
  let reply!: (view: DeferralView) => void;
  answer.current = new Promise((resolve) => (reply = resolve));
  function Bare() {
    const { run } = useWrite(copy.open, "ready");
    return <button onClick={() => void run(() => releaseBlock(PARTY))} />;
  }
  render(<Bare />);
  const button = screen.getByRole("button");
  fireEvent.click(button);
  // The answer is there, React has not drawn it yet.
  await act(async () => {
    reply({ status: "done" });
    for (let i = 0; i < 9; i++) await Promise.resolve();
    button.click();
  });
  expect(sent).toHaveLength(1);
  await act(async () => button.click());
  expect(sent).toHaveLength(2);
});

test("a second click right after a block left releases no block now in its place", async () => {
  answer.current = { status: "done" };
  const blocks = (...parties: string[]) =>
    parties.map((party) => (
      <ReleaseButton key={party} partyId={party} fallbackFocusId="ready" />
    ));
  const { rerender } = render(blocks(PARTY, "next"));
  fireEvent.click(screen.getAllByRole("button", { name: copy.release })[0]!);
  await waitFor(() => expect(sent).toHaveLength(1));
  rerender(blocks("next"));
  const release = screen.getByRole("button", { name: copy.release });
  fireEvent.click(release);
  await waitFor(() => expect(release.getAttribute("aria-disabled")).toBeNull());
  expect(sent).toEqual([["release", PARTY]]);
});

// After the write: a confirmed or open write may move the block, and once it left focus moves to "Bereit"; an
// answer lost on the way reads the page again; a refusal moves nothing and shows its message. Two clicks before
// the answer send one write.
const open = (message: string) => ({ status: "open", message });
test.each([
  ["a deferral confirmed", "defer", { status: "done" }, undefined],
  ["a deferral whose answer was lost", "defer", "lost", copy.open],
  ["a deferral answered open", "defer", open(copy.open), copy.open],
  ["“Jetzt abrechnen” confirmed", "release", { status: "done" }, undefined],
  [
    "“Jetzt abrechnen” answered open",
    "release",
    open(copy.releaseOpen),
    copy.releaseOpen,
  ],
  [
    "“Jetzt abrechnen” refused",
    "release",
    { status: "refused", message: copy.errors.party_not_found! },
    copy.errors.party_not_found,
  ],
])("%s", async (name, write, view, message) => {
  answer.current = view;
  let leave: () => void;
  if (write === "defer") {
    ({ leave } = openPopover());
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(copy.choices.endOfWeek) }),
    );
  } else {
    ({ leave } = mount(
      <ReleaseButton partyId={PARTY} fallbackFocusId="ready" />,
    ));
    const release = screen.getByRole("button", { name: copy.release });
    release.focus();
    fireEvent.click(release);
    fireEvent.click(release);
  }
  await waitFor(() => expect(sent).toHaveLength(1));
  if (message === undefined) {
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  } else {
    expect((await screen.findByRole("alert")).textContent).toContain(message);
  }
  expect(rereadPage).toHaveBeenCalledTimes(view === "lost" ? 1 : 0);
  leave();
  const bereit = screen.getByRole("heading", { name: "Bereit" });
  expect(document.activeElement === bereit).toBe(!name.endsWith("refused"));
});
