import { useState } from "react";

/**
 * The refusal, or the open or outdated outcome, a form shows; undefined while its write runs, so the same refusal again
 * is a new alert, announced again. A refusal is about what was entered, so it goes once `inputs` change by hand; the
 * others stay.
 */
export function useShownAnswer<State extends { status: string }>(
  state: State,
  pending: boolean,
  inputs: readonly unknown[],
):
  Extract<State, { status: "refused" | "uncertain" | "outdated" }> | undefined {
  const entered = JSON.stringify(inputs);
  const [answered, setAnswered] = useState({ state, entered });
  if (answered.state !== state) setAnswered({ state, entered });
  const shows =
    !pending &&
    (state.status === "uncertain" ||
      state.status === "outdated" ||
      (state.status === "refused" && answered.entered === entered));
  return shows
    ? (state as ReturnType<typeof useShownAnswer<State>>)
    : undefined;
}
