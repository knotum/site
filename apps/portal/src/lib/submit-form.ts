import { unstable_rethrow } from "next/navigation";
import { startTransition, type SubmitEvent } from "react";

import { rereadPage } from "./reread-page";

/**
 * Sends a form to its action (`useActionState`) and leaves every field as it is. A form's own `action` prop resets
 * the form after each answer, a refusal too: a Radix select or radio group then reports its first value as a
 * change, and a native checkbox shows its first state again, so a second click would send what nobody chose.
 * Call it from `onSubmit`. With an `action` prop beside it, React keeps a click made before the scripts have loaded
 * and sends it afterwards, two clicks as two identical writes; without scripts nothing is sent.
 */
export function submitKeepingFields(
  event: SubmitEvent<HTMLFormElement>,
  action: (form: FormData) => void,
): void {
  event.preventDefault();
  const form = new FormData(event.currentTarget, event.nativeEvent.submitter);
  startTransition(() => action(form));
}

/**
 * Wraps a server action, called directly or through `useActionState`, so an answer that never arrives (the
 * connection breaks, the server fails) keeps the form on screen instead of throwing into the region's error
 * boundary: the write may have happened, so the page is read again and the call answers `uncertain(reread)`, where
 * `reread` says whether that read worked. It never sends the write a second time. Next's own errors, a redirect to
 * the login, pass through.
 */
export function uncertainWhenLost<Args extends unknown[], Answer>(
  action: (...args: Args) => Promise<Answer>,
  uncertain: (reread: boolean) => Answer,
): (...args: Args) => Promise<Answer> {
  return async (...args) => {
    try {
      return await action(...args);
    } catch (error) {
      unstable_rethrow(error);
    }
    try {
      await rereadPage();
      return uncertain(true);
    } catch (error) {
      unstable_rethrow(error);
      return uncertain(false);
    }
  };
}
