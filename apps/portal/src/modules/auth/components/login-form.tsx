"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { Field, Input } from "@knotum/ui/forms/field";
import { useHydrated } from "@knotum/ui/hooks/use-hydrated";
import { Button } from "@knotum/ui/primitives/button";
import { Text } from "@knotum/ui/typography/text";
import { loginPage } from "@/content/login";
import { routes } from "@/lib/routes";
import { submitKeepingFields } from "@/lib/submit-form";

import { login, type LoginState } from "../server/actions";

/** Keep a real POST target for password managers, even when logout renders the form on the client. */
export function LoginForm() {
  const hydrated = useHydrated();
  const [state, action, pending] = useActionState<LoginState, FormData>(
    login,
    {},
    routes.login,
  );
  // Only a refusal before hydration needs the server to fill the e-mail. Keep edits through navigation.
  const [initialUsername] = useState(state.username);
  const password = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (state.signedIn) window.location.replace(routes.home);
    else if (state.message && inFlight.current) {
      if (password.current) password.current.value = "";
      inFlight.current = false;
    }
  }, [state]);

  const { fields, submit } = loginPage;
  return (
    <form
      id="login"
      action={hydrated ? routes.login : action}
      method={hydrated ? "post" : undefined}
      onSubmit={(event) => {
        // A second submit can arrive before React has disabled the button.
        if (inFlight.current) {
          event.preventDefault();
          return;
        }
        inFlight.current = true;
        submitKeepingFields(event, action);
      }}
      className="flex flex-col gap-5"
    >
      <Field label={fields.email} htmlFor="login-email">
        <Input
          id="login-email"
          name="username"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          defaultValue={initialUsername}
        />
      </Field>
      <Field label={fields.password} htmlFor="login-password">
        <Input
          ref={password}
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
        />
      </Field>
      {state.message ? (
        <Text
          role="alert"
          size="small"
          tone="inherit"
          className="font-semibold text-on-status-critical"
        >
          {state.message}
        </Text>
      ) : null}
      <Button type="submit" size="lg" disabled={pending || state.signedIn}>
        {submit}
      </Button>
    </form>
  );
}
