"use client";

import { useSyncExternalStore } from "react";

import { navigation } from "@/content/navigation";
import { berlinDay, formatBerlinMoment } from "@/lib/format";

const HOUR_MS = 60 * 60 * 1000;

/**
 * Calls back at every full hour, as Berlin's midnight always falls on one, and when the tab is looked at again: a
 * sleeping computer or a background tab may have held the timer.
 */
function onHour(callback: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const tick = () => {
    clearTimeout(timer);
    timer = setTimeout(tick, HOUR_MS - (Date.now() % HOUR_MS));
    callback();
  };
  timer = setTimeout(tick, HOUR_MS - (Date.now() % HOUR_MS));
  window.addEventListener("focus", tick);
  document.addEventListener("visibilitychange", tick);
  return () => {
    clearTimeout(timer);
    window.removeEventListener("focus", tick);
    document.removeEventListener("visibilitychange", tick);
  };
}

/**
 * "Abgeglichen 15:04", or "Abgeglichen 14.12., 15:04" when that was not today in Berlin. The admin layout does not
 * render again while the tab moves between pages, so the browser follows the day itself. `renderedOn` is the
 * server's Berlin day, which the first render in the browser repeats.
 */
export function SyncTime({
  succeededAt,
  renderedOn,
}: {
  succeededAt: string;
  renderedOn: string;
}) {
  const today = useSyncExternalStore(
    onHour,
    () => berlinDay(new Date()),
    () => renderedOn,
  );
  return navigation.synced.replace(
    "{time}",
    formatBerlinMoment(succeededAt, today) ?? "",
  );
}
