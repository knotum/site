import { useState } from "react";

/**
 * The refusal or open outcome a form shows; undefined while its write runs, so the same refusal again is a new alert,
 * announced again. A refusal is about what was entered, so it goes once `inputs` change by hand; an open outcome stays.
 */
export function useShownAnswer<State extends { status: string }>(
  state: State,
  pending: boolean,
  inputs: readonly unknown[],
): Extract<State, { status: "refused" | "uncertain" }> | undefined {
  const entered = JSON.stringify(inputs);
  const [answered, setAnswered] = useState({ state, entered });
  if (answered.state !== state) setAnswered({ state, entered });
  const shows =
    !pending &&
    (state.status === "uncertain" ||
      (state.status === "refused" && answered.entered === entered));
  return shows
    ? (state as ReturnType<typeof useShownAnswer<State>>)
    : undefined;
}
