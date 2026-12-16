import "server-only";

import { randomUUID } from "node:crypto";

import createClient, { type Client, type Middleware } from "openapi-fetch";

import type { paths } from "./schema.ts";
import { type Method, timeoutFor } from "./timeouts.ts";

/**
 * The typed client of the knotum API: openapi-fetch over the generated
 * `paths`, one method per HTTP method. An HTTP error comes back as
 * `{ error, response }` with the API's envelope (branch on `error.code`); a
 * call that got no usable answer throws a `KnotumApiError` with its cause.
 */
export type KnotumApiClient = Pick<Client<paths>, Method>;

export interface KnotumApiClientOptions {
  /** The API's origin, e.g. `https://api.example.test`; paths start with `/api/v1`. */
  baseUrl: string;
  /** Defaults to the global `fetch`; tests and the stub inject their own. */
  fetch?: (request: Request) => Promise<Response>;
}

/**
 * Why a call got no usable answer. `timeout`: the operation's timeout ran out
 * (after a write, re-read: it may have happened); `aborted`: the caller's
 * signal; `network`: no response, a redirect included (`redirect: "error"`);
 * `off_contract`: a success whose body is not JSON.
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

const METHODS: readonly Method[] = ["GET", "PUT", "POST", "DELETE", "PATCH"];

type Call = (path: string, init?: Record<string, unknown>) => Promise<unknown>;

function reasonOf(
  error: unknown,
  timeout: AbortSignal,
  caller: AbortSignal | undefined,
): KnotumApiFailureCause {
  if (timeout.aborted) return "timeout";
  if (caller?.aborted) return "aborted";
  if (error instanceof SyntaxError) return "off_contract";
  return "network";
}

/**
 * Creates the client for one API origin. Every call is `cache: "no-store"`,
 * never follows a redirect, sends a fresh `x-request-id` and is aborted after
 * its operation's timeout (`timeouts.ts`), reading the body included.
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
      const tagRequest: Middleware = {
        onRequest: ({ request }) => {
          request.headers.set("x-request-id", requestId);
        },
      };
      try {
        return await call(path, {
          ...init,
          signal: caller ? AbortSignal.any([caller, timeout]) : timeout,
          middleware: [
            ...((init.middleware as Middleware[] | undefined) ?? []),
            tagRequest,
          ],
        });
      } catch (error) {
        throw new KnotumApiError(
          operation,
          reasonOf(error, timeout, caller),
          requestId,
          { cause: error },
        );
      }
    };
  }
  return wrapped as unknown as KnotumApiClient;
}
