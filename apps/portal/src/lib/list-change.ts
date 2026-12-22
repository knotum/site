"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type FocusEvent,
} from "react";

/** Longer than the gap between the clicks of a double click, shorter than a deliberate next one. */
const SETTLE_MS = 500;

let settling = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: boolean) {
  settling = next;
  listeners.forEach((listener) => listener());
}

/** Holds the writes of every row back for a moment, as what lies under the pointer or has focus just changed. */
export function holdWrites(): void {
  clearTimeout(timer);
  timer = setTimeout(() => set(false), SETTLE_MS);
  set(true);
}

/**
 * Focus goes to the page's `<main>`, unless something else holds it already. `<main>` is focusable only while it
 * holds it: otherwise a click on plain text would put it there, and Tab would start from the top.
 */
function focusMain() {
  const active = document.activeElement;
  if (active !== null && active !== document.body) return;
  const main = document.querySelector<HTMLElement>("main");
  if (!main) return;
  main.tabIndex = -1;
  main.addEventListener("blur", () => main.removeAttribute("tabindex"), {
    once: true,
  });
  main.focus({ preventScroll: true });
}

/**
 * The props of a list (`<ul>`) whose rows leave once a write confirmed; `rows` are the keys of its `<li>`s, each
 * with `tabIndex={-1}` and a name. When they change or the list leaves the page, `useSettling` holds: another row
 * may lie under the pointer now, in this list or in one below it. When the row that held focus leaves, focus moves
 * to the row now in its place (or to the last one), never to a control that writes; without any row left, to the
 * page's `<main>`.
 */
export function useRowList(rows: readonly string[]) {
  const list = useRef<HTMLUListElement>(null);
  /** The index of the row that last held focus, while focus is in the list. */
  const focusedRow = useRef<number | undefined>(undefined);
  const key = rows.join();

  // The cleanup runs on a change and on unmount, but not when the list first appears.
  useLayoutEffect(() => holdWrites, [key]);

  useEffect(() => {
    const index = focusedRow.current;
    const active = document.activeElement;
    if (index === undefined || (active !== null && active !== document.body)) {
      return;
    }
    const items = list.current?.querySelectorAll<HTMLElement>(":scope > li");
    if (items?.length) items[Math.min(index, items.length - 1)]!.focus();
    else focusMain();
  }, [key]);

  // The last row may take its whole region with it.
  useEffect(
    () => () => {
      if (focusedRow.current !== undefined) focusMain();
    },
    [],
  );

  return {
    ref: list,
    onFocus: (event: FocusEvent<HTMLUListElement>) => {
      const row = event.target.closest("li");
      focusedRow.current = row
        ? Array.prototype.indexOf.call(list.current?.children, row)
        : undefined;
    },
    onBlur: (event: FocusEvent<HTMLUListElement>) => {
      // Focus moved elsewhere on purpose: forget the row. A row that leaves blurs to nothing.
      if (event.relatedTarget !== null) focusedRow.current = undefined;
    },
  };
}

/**
 * True for a moment after `holdWrites`. A row sends nothing meanwhile, so the second click of a double click never
 * writes to what moved into place.
 */
export function useSettling(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => settling,
    () => false,
  );
}
