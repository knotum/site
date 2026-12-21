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

/** What the login form shows after an attempt: a message, and the e-mail to fill in again. */
export type LoginState = { message?: string; username?: string };

/** The API's limits, which the form sets as well (docs/specs/admin-app.md, Session, Login). */
const MAX_USERNAME = 254;
const MAX_PASSWORD = 128;

/**
 * The neutral message comes no sooner than this after the login's start. A right password on an account without
 * access takes one API call more (`/auth/me`) than a wrong one; without the floor, the time would tell them apart.
 */
const REFUSAL_FLOOR_MS = 500;

const refusalFloor = (startedAt: number) =>
  new Promise((resolve) =>
    setTimeout(
      resolve,
      Math.max(0, startedAt + REFUSAL_FLOOR_MS - performance.now()),
    ),
  );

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

  const attempt = countLoginAttempt(await headers());
  if (!attempt.ok) {
    logAuth("rate_limited", {});
    return { message: loginPage.messages.rateLimited };
  }

  const jar = await cookies();
  endSession(jar);

  const username = text(form.get("username")).trim();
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
    if (message === "invalidCredentials") await refusalFloor(startedAt);
    return { message: loginPage.messages[message], username };
  }

  openSession(jar, result.grant, config.clientId);
  logAuth("signed_in", { userId: result.grant.userId });
  redirect(routes.home);
}

/** Ends the session, revokes it with the client that opened it, and goes to `/login`. */
export async function logout(): Promise<never> {
  const session = endSession(await cookies());
  if (session) logAuth("logged_out", { userId: session.userId });
  redirect(routes.login);
}
