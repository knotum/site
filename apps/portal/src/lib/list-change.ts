"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type FocusEvent,
  type RefObject,
} from "react";

/** Longer than the gap between the clicks of a double click, shorter than a deliberate next one. */
export const SETTLE_MS = 500;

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
 * For a dialog, popover, form or question on a page whose rows write: holds writes back when it closes, whatever
 * closed it, or leaves the page while open. The second click of a double click on its last button would otherwise
 * reach the row behind it, or the one that moves up. Call it with the state that shows it.
 */
export function useHoldOnClose(open: boolean): void {
  useLayoutEffect(() => (open ? holdWrites : undefined), [open]);
}

/**
 * For a dialog that a click opens: its `close`, except for a moment after it opened. The second click of a double
 * click on the opening button hits the backdrop, or whatever of the dialog lies there, and would close it unseen.
 * Escape closes it at once: that is no click.
 */
export function useCloseOnceSeen(open: boolean, close: () => void): () => void {
  const openedAt = useRef(0);
  const escaped = useRef(false);
  useLayoutEffect(() => {
    if (!open) return;
    openedAt.current = performance.now();
    escaped.current = false;
    // On `window`, so it is seen before the dialog answers the same key.
    const track = (event: KeyboardEvent) => {
      escaped.current = event.key === "Escape";
    };
    window.addEventListener("keydown", track, { capture: true });
    return () =>
      window.removeEventListener("keydown", track, { capture: true });
  }, [open]);
  return useCallback(() => {
    if (escaped.current || performance.now() - openedAt.current >= SETTLE_MS) {
      close();
    }
  }, [close]);
}

/** For a region that loads after the ones below it: they move down when it appears, so writes are held back then. */
export function HoldWritesOnAppear(): null {
  useLayoutEffect(holdWrites, []);
  return null;
}

/**
 * Focus goes to the page's `<main>`, unless something else holds it already. `<main>` is focusable only while it
 * holds it: otherwise a click on plain text would put it there, and Tab would start from the top.
 */
function focusMain() {
  const active = document.activeElement;
  if (active !== null && active !== document.body) return;
  focusableMain()?.focus({ preventScroll: true });
}

function focusableMain(): HTMLElement | null {
  const main = document.querySelector<HTMLElement>("main");
  if (!main) return null;
  main.tabIndex = -1;
  main.addEventListener("blur", () => main.removeAttribute("tabindex"), {
    once: true,
  });
  return main;
}

/**
 * Where the focus goes once what held it left: to the first element `ids` names or, when their regions could not be
 * read again and are gone too, to `<main>`.
 */
export function fallbackFocus(
  ...ids: readonly (string | undefined)[]
): HTMLElement | null {
  for (const id of ids) {
    const element = id === undefined ? null : document.getElementById(id);
    if (element !== null) return element;
  }
  return focusableMain();
}

/** `fallbackFocus` for a dialog whose trigger may leave (`fallbackFocusRef`). */
export function useFallbackFocus(
  id: string | undefined,
  other?: string,
): RefObject<HTMLElement | null> {
  return useMemo(
    () => ({
      get current() {
        return fallbackFocus(id, other);
      },
      set current(_) {},
    }),
    [id, other],
  );
}

/**
 * The props of a list (`<ul>`) whose rows leave once a write confirmed; `rows` are the keys of its `<li>`s, each
 * with `tabIndex={-1}` and a name, and of whatever else comes and goes above them. When they change or the list leaves the page, `useSettling` holds: another row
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

/**
 * True for a moment after `shown` turned true: an outcome took the place of the button just pressed, and the second
 * click of a double click would dismiss it unread, on "Schließen" or beside the shrunken dialog. Ignore closing then.
 * The same for a question that opens under the pointer: ignore its answer then, or that click confirms it unread.
 */
export function useFreshOutcome(shown: boolean): boolean {
  useLayoutEffect(() => {
    if (shown) holdWrites();
  }, [shown]);
  return useSettling() && shown;
}
