"use client";

import { useSyncExternalStore } from "react";

import { navigation } from "@/content/navigation";
import { berlinDay, formatBerlinMoment } from "@/lib/format";

const MINUTE_MS = 60 * 1000;

/** Calls back every minute, and when the tab is looked at again: a sleeping tab may have held the timer. */
function onMinute(callback: () => void): () => void {
  const timer = setInterval(callback, MINUTE_MS);
  window.addEventListener("focus", callback);
  document.addEventListener("visibilitychange", callback);
  return () => {
    clearInterval(timer);
    window.removeEventListener("focus", callback);
    document.removeEventListener("visibilitychange", callback);
  };
}

/**
 * "Abgeglichen 15:04", or "Abgeglichen 14.12., 15:04" when that was not today in Berlin. The admin layout does not
 * render again while the tab moves between pages, so the browser follows the day itself. `renderedOn` is the
 * server's Berlin day: the first render in the browser repeats it, and a browser whose clock is behind keeps it.
 */
export function SyncTime({
  succeededAt,
  renderedOn,
}: {
  succeededAt: string;
  renderedOn: string;
}) {
  const today = useSyncExternalStore(
    onMinute,
    () => {
      const day = berlinDay(new Date());
      return day > renderedOn ? day : renderedOn;
    },
    () => renderedOn,
  );
  return navigation.synced.replace(
    "{time}",
    formatBerlinMoment(succeededAt, today) ?? "",
  );
}
