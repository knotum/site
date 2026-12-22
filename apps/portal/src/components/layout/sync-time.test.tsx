import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { SyncTime } from "./sync-time";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

// The admin layout does not render again while a tab stays open, so the browser itself has to notice the new day.
test.each([
  ["a tab left open past midnight in Berlin", "2026-12-08"],
  ["a browser whose clock is a day behind", "2026-12-09"],
])("%s shows the last import with its date", (_name, renderedOn) => {
  // Half a minute before the end of the import's day in Berlin, by the browser's clock.
  vi.useFakeTimers({ now: new Date("2026-12-08T22:59:30Z") });
  const { container } = render(
    <SyncTime succeededAt="2026-12-08T14:04:00Z" renderedOn={renderedOn} />,
  );
  if (renderedOn === "2026-12-08") {
    expect(container.textContent).toBe("Abgeglichen 15:04");
    act(() => vi.advanceTimersByTime(60_000));
  }
  expect(container.textContent).toBe("Abgeglichen 08.12., 15:04");
});
