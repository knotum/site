import { startTransition, type SubmitEvent } from "react";

/**
 * Sends a form to its action (`useActionState`) and leaves every field as it is. A form's own `action` prop resets
 * the form after each answer, a refusal too: a Radix select or radio group then reports its first value as a
 * change, and a native checkbox shows its first state again, so a second click would send what nobody chose.
 * Call it from `onSubmit`; an `action` prop beside it still serves the form before hydration.
 */
export function submitKeepingFields(
  event: SubmitEvent<HTMLFormElement>,
  action: (form: FormData) => void,
): void {
  event.preventDefault();
  const form = new FormData(event.currentTarget, event.nativeEvent.submitter);
  startTransition(() => action(form));
}
