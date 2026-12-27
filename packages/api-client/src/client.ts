import "server-only";

import { randomUUID } from "node:crypto";

import createClient, { type Client, type Middleware } from "openapi-fetch";
import * as z from "zod/mini";

import type { paths } from "./schema.ts";
import { type Method, timeoutFor } from "./timeouts.ts";

/**
 * The typed client of the knotum API: openapi-fetch over the generated
 * `paths`, one method per HTTP method. An HTTP error comes back as
 * `{ error, response }` with the API's envelope (branch on `error.code`); a
 * call without a usable answer - none, or one off the contract - throws a
 * `KnotumApiError` with its cause, so `error` and `data` are never a default.
 */
export type KnotumApiClient = Pick<Client<paths>, Method>;

export interface KnotumApiClientOptions {
  /** The API's origin, e.g. `https://api.example.test`; paths start with `/api/v1`. */
  baseUrl: string;
  /** Defaults to the global `fetch`; tests and the stub inject their own. `RequestNotSent`: it sent nothing. */
  fetch?: (request: Request) => Promise<Response>;
}

/**
 * Why a call got no usable answer. `timeout`: the operation's timeout ran out
 * (after a write, re-read: it may have happened); `aborted`: the caller's
 * signal; `network`: the request was sent and no response came, or it broke
 * off, a redirect included (`redirect: "error"`); `off_contract`: an answer
 * the contract does not describe - an error without the API's envelope, or a
 * success without the body its operation declares.
 */
export type KnotumApiFailureCause =
  "timeout" | "aborted" | "network" | "off_contract";

export class KnotumApiError extends Error {
  override name = "KnotumApiError";
  /** `"POST /api/v1/auth/token"` */
  readonly operation: string;
  readonly reason: KnotumApiFailureCause;
  /** The `x-request-id` the call sent, for the API's logs. */
  readonly requestId: string;

  constructor(
    operation: string,
    reason: KnotumApiFailureCause,
    requestId: string,
    options?: ErrorOptions,
  ) {
    super(`${operation} failed: ${reason} (request ${requestId})`, options);
    this.operation = operation;
    this.reason = reason;
    this.requestId = requestId;
  }
}

/**
 * What an injected `fetch` rejects with when it did not send the request. The call then throws `cause` as it is,
 * never a `KnotumApiError`: that one says a request was sent, so a write "may have happened".
 */
export class RequestNotSent extends Error {
  override name = "RequestNotSent";

  constructor(cause: unknown) {
    super("The request was not sent.", { cause });
  }
}

/** The API's error envelope (ADR 0006): branch on `code`, never on `detail`. */
export const ErrorEnvelope = z.object({ code: z.string(), detail: z.string() });

/** Successes the contract declares without a body (`204`, `202 Accepted`). */
const BODILESS = new Set([202, 204]);

/** Options that are the client's, never a call's: a call cannot send elsewhere. */
const CLIENT_ONLY = new Set(["baseUrl", "fetch", "Request"]);

const METHODS: readonly Method[] = ["GET", "PUT", "POST", "DELETE", "PATCH"];

type Call = (
  path: string,
  init?: Record<string, unknown>,
) => Promise<{ data?: unknown; error?: unknown; response: Response }>;

/**
 * Creates the client for one API origin. Every call is `cache: "no-store"`,
 * never follows a redirect, goes to `baseUrl` only, sends a fresh
 * `x-request-id` and is aborted after its operation's timeout (`timeouts.ts`),
 * reading the body included; a call cannot override any of these.
 */
export function createKnotumApiClient({
  baseUrl,
  fetch,
}: KnotumApiClientOptions): KnotumApiClient {
  if (!URL.canParse(baseUrl)) {
    throw new TypeError("createKnotumApiClient needs an absolute baseUrl.");
  }
  const client = createClient<paths>({
    baseUrl,
    ...(fetch ? { fetch } : {}),
    redirect: "error",
    cache: "no-store",
  });

  const wrapped: Partial<Record<Method, Call>> = {};
  for (const method of METHODS) {
    const call = client[method] as unknown as Call;
    wrapped[method] = async (path, init = {}) => {
      const operation = `${method} ${path}`;
      const requestId = randomUUID();
      const timeout = AbortSignal.timeout(timeoutFor(method, path));
      const caller = init.signal as AbortSignal | undefined;
      // Which phase a failure happened in: only one after sending is the network's.
      const at: { phase: "request" | "sent" | "response" } = {
        phase: "request",
      };
      const track: Middleware = {
        onRequest: ({ request }) => {
          request.headers.set("x-request-id", requestId);
          at.phase = "sent";
        },
        onResponse: () => {
          at.phase = "response";
        },
      };
      const fail = (reason: KnotumApiFailureCause, cause?: unknown) =>
        new KnotumApiError(operation, reason, requestId, { cause });

      const callInit = Object.fromEntries(
        Object.entries(init).filter(([key]) => !CLIENT_ONLY.has(key)),
      );
      let result: Awaited<ReturnType<Call>>;
      try {
        result = await call(path, {
          ...callInit,
          signal: caller ? AbortSignal.any([caller, timeout]) : timeout,
          middleware: [
            ...((callInit.middleware as Middleware[] | undefined) ?? []),
            track,
          ],
          redirect: "error",
          cache: "no-store",
        });
      } catch (error) {
        if (error instanceof RequestNotSent) throw error.cause;
        if (timeout.aborted) throw fail("timeout", error);
        if (caller?.aborted) throw fail("aborted", error);
        if (at.phase === "response" && error instanceof SyntaxError) {
          throw fail("off_contract", error);
        }
        if (at.phase !== "request") throw fail("network", error);
        throw error; // failed before sending: a bug in the call, not the API's
      }

      const { data, error, response } = result;
      if (!response.ok && !ErrorEnvelope.safeParse(error).success) {
        throw fail("off_contract");
      }
      if (response.ok && data === undefined && !BODILESS.has(response.status)) {
        throw fail("off_contract");
      }
      return result;
    };
  }
  return wrapped as unknown as KnotumApiClient;
}
