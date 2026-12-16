import "server-only";

import * as z from "zod/mini";

import {
  ErrorEnvelope,
  KnotumApiError,
  type KnotumApiClient,
  type KnotumApiFailureCause,
} from "./client.ts";

/** An application client of the knotum API; the secret never leaves the server. */
export interface ClientCredentials {
  clientId: string;
  clientSecret: string;
}

/** The grants of `POST /api/v1/auth/token` the site uses. */
export type TokenGrant =
  | { grant_type: "client_credentials"; scope?: string }
  | {
      grant_type: "password";
      username: string;
      password: string;
      scope?: string;
    }
  | { grant_type: "refresh_token"; refresh_token: string };

const AccessToken = z.object({
  access_token: z.string().check(z.minLength(1)),
  token_type: z.string(),
  expires_in: z.int().check(z.positive()),
  scope: z.string(),
  refresh_token: z.optional(z.nullable(z.string())),
  refresh_expires_in: z.optional(z.nullable(z.int().check(z.positive()))),
});
export type AccessToken = z.infer<typeof AccessToken>;

/**
 * Why no token came back: the API's error `code` with its HTTP status (for
 * the token endpoint `invalid_grant`, `invalid_client`, ...), or a cause of
 * `KnotumApiError`; an answer off the contract is `off_contract`, never a
 * default.
 */
export type TokenFailure =
  | { cause: "http"; status: number; code: string }
  | { cause: KnotumApiFailureCause };

export type TokenResult =
  { ok: true; token: AccessToken } | { ok: false; failure: TokenFailure };

/**
 * HTTP Basic as the API decodes it: base64 of `id:secret`, UTF-8, split at the
 * first colon - so an id with a colon cannot be sent.
 */
function basic({ clientId, clientSecret }: ClientCredentials): string {
  if (clientId.includes(":")) {
    throw new TypeError(
      "A client id with a colon cannot be sent by HTTP Basic.",
    );
  }
  return `Basic ${Buffer.from(`${clientId}:${clientSecret}`, "utf8").toString("base64")}`;
}

/**
 * `POST /api/v1/auth/token`, form-encoded, the client authenticated by HTTP
 * Basic. The body is parsed against the contract; nothing of the request or
 * the answer is logged here.
 */
export async function requestToken(
  api: KnotumApiClient,
  client: ClientCredentials,
  grant: TokenGrant,
): Promise<TokenResult> {
  try {
    const { data, error, response } = await api.POST("/api/v1/auth/token", {
      body: grant,
      bodySerializer: (body: Record<string, string | null | undefined>) =>
        new URLSearchParams(
          Object.entries(body).filter(
            (entry): entry is [string, string] => typeof entry[1] === "string",
          ),
        ).toString(),
      headers: {
        Authorization: basic(client),
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    if (response.ok) {
      const token = AccessToken.safeParse(data);
      return token.success
        ? { ok: true, token: token.data }
        : { ok: false, failure: { cause: "off_contract" } };
    }
    const envelope = ErrorEnvelope.safeParse(error);
    return envelope.success
      ? {
          ok: false,
          failure: {
            cause: "http",
            status: response.status,
            code: envelope.data.code,
          },
        }
      : { ok: false, failure: { cause: "off_contract" } };
  } catch (error) {
    if (error instanceof KnotumApiError) {
      return { ok: false, failure: { cause: error.reason } };
    }
    throw error;
  }
}
