"use client";

import { useActionState } from "react";

import { subjects as copy } from "@/content/subjects";
import { useSettling } from "@/lib/list-change";
import { submitKeepingFields, uncertainWhenLost } from "@/lib/submit-form";

import type { SubjectActionState } from "../server/actions";

const uncertain = (reread: boolean): SubjectActionState => ({
  message: reread ? copy.errors.unknown : copy.errors.unknownStale,
});

/** One of the screen's writes, as its form uses it. */
export interface Write {
  /** The last answer's message, only once the write is over, so the same refusal is announced again. */
  message: string | undefined;
  pending: boolean;
  /** No submit is taken now: the write runs, or the list just changed. */
  held: boolean;
  submit: (event: React.SubmitEvent<HTMLFormElement>) => void;
}

/**
 * Sends one write per submit: nothing goes out while one runs or just after the list changed (Rules of the arc, "One
 * click, one write"). `onAnswer` hears each start (nothing) and each message, which may outlive the row.
 */
export function useWrite(
  action: (
    previous: SubjectActionState,
    form: FormData,
  ) => Promise<SubjectActionState>,
  onAnswer: (answer: SubjectActionState) => void = () => {},
): Write {
  const settling = useSettling();
  const [state, send, pending] = useActionState<SubjectActionState, FormData>(
    async (previous, form) => {
      const answer = await uncertainWhenLost(action, uncertain)(previous, form);
      onAnswer(answer);
      return answer;
    },
    {},
  );
  return {
    message: pending ? undefined : state.message,
    pending,
    held: pending || settling,
    submit: (event) => {
      if (pending || settling) {
        event.preventDefault();
        return;
      }
      submitKeepingFields(event, send);
    },
  };
}
