"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";

import { loginPage } from "@/content/login";
import { serverEnv } from "@/lib/env";
import { routes } from "@/lib/routes";

import { logAuth } from "./log";
import { authenticate, LOGIN_FAILURES } from "./login";
import { apiClient, endSession, openSession, revoke } from "./session";
import { countLoginAttempt } from "./throttle";

/** On refusal the form shows the message and fills the e-mail in again. */
export type LoginState = {
  message?: string;
  username?: string;
  signedIn?: true;
};

/** The API's limits, which the form sets as well (docs/specs/admin-app.md, Session, Login). */
const MAX_USERNAME = 254;
const MAX_PASSWORD = 128;

/**
 * The neutral message of an attempt the API answered comes at a multiple of this after the login's start. A right
 * password on an account without access takes one API call more (`/auth/me`) than a wrong one. The step narrows
 * what the time tells; it does not remove it: a slow API can push only the longer attempt into the next step.
 * Empty or over-long input is refused at once, as no API is asked, and `me_failed` is a technical error with its
 * own message.
 */
const REFUSAL_STEP_MS = 500;

const nextRefusalStep = (startedAt: number) => {
  const elapsed = performance.now() - startedAt;
  const until = Math.ceil(elapsed / REFUSAL_STEP_MS) * REFUSAL_STEP_MS;
  return new Promise((resolve) => setTimeout(resolve, until - elapsed));
};

const text = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value : "";

/**
 * Logs in with e-mail and password through the API's password grant. Each attempt counts against the throttle
 * and leaves one `[auth]` line; success sets the session cookie and goes to `/`. A session the request already
 * carries ends first.
 */
export async function login(
  _previous: LoginState,
  form: FormData,
): Promise<LoginState> {
  const config = serverEnv().knotumApi;
  if (!config) {
    logAuth("not_configured", {});
    return { message: loginPage.messages.notConfigured };
  }

  const username = text(form.get("username")).trim();
  const requestHeaders = await headers();
  const attempt = countLoginAttempt(requestHeaders);
  if (!attempt.ok) {
    logAuth("rate_limited", {});
    return {
      message: loginPage.messages.rateLimited,
      username: username.slice(0, MAX_USERNAME),
    };
  }

  const jar = await cookies();
  endSession(jar);

  const password = text(form.get("password"));
  if (
    !username ||
    !password ||
    username.length > MAX_USERNAME ||
    password.length > MAX_PASSWORD
  ) {
    logAuth("invalid_request", { source: "form" });
    return {
      message: loginPage.messages.invalidCredentials,
      username: username.slice(0, MAX_USERNAME),
    };
  }

  const startedAt = performance.now();
  const result = await authenticate(apiClient(config.url), config, {
    username,
    password,
  });
  if (result.outcome !== "signed_in") {
    const { message, forgive } = LOGIN_FAILURES[result.outcome];
    if (forgive) attempt.forgive();
    const { revoke: refreshToken } = result;
    if (refreshToken) after(() => revoke(refreshToken, config.clientId));
    logAuth(result.outcome, result.context);
    if (message === "invalidCredentials") await nextRefusalStep(startedAt);
    return { message: loginPage.messages[message], username };
  }

  openSession(jar, result.grant, config.clientId);
  logAuth("signed_in", { userId: result.grant.userId });
  // A Server Action redirect after hydration would only change the route in the current document.
  if (requestHeaders.has("next-action")) return { signedIn: true };
  redirect(routes.home);
}

/** Ends the session, revokes it with the client that opened it, and goes to `/login`. */
export async function logout(): Promise<never> {
  const session = endSession(await cookies());
  if (session) logAuth("logged_out", { userId: session.userId });
  redirect(routes.login);
}
