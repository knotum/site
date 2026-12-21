"use client";

import { useActionState } from "react";

import { Field, Input } from "@knotum/ui/forms/field";
import { Button } from "@knotum/ui/primitives/button";
import { Text } from "@knotum/ui/typography/text";
import { loginPage } from "@/content/login";

import { login, type LoginState } from "../server/actions";

/** The login form: a server action, so it works before hydration (docs/specs/admin-app.md, Target shape). */
export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    login,
    {},
  );
  const { fields, submit } = loginPage;
  return (
    <form action={action} className="flex flex-col gap-5">
      <Field label={fields.email} htmlFor="login-email">
        <Input
          id="login-email"
          name="username"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          defaultValue={state.username}
        />
      </Field>
      <Field label={fields.password} htmlFor="login-password">
        <Input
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
      <Button type="submit" size="lg" disabled={pending}>
        {submit}
      </Button>
    </form>
  );
}
