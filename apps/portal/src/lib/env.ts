import "server-only";

import * as z from "zod/mini";

/**
 * The portal's runtime environment, read in one place. `instrumentation.ts`
 * parses it once at server start, so a malformed variable stops the server
 * there; nothing is parsed at import time, so `next build` runs without any
 * variable set.
 *
 * `KNOTUM_API_CLIENT_SECRET` is the switch (docs/specs/admin-app.md, Session,
 * Env): absent or empty, the knotum API is "not configured", whatever the URL
 * and the client id hold. With a secret, both must be valid. The real secret
 * lives only in the deployment, never in a checkout's env file.
 */

/** A variable that is present but breaks its rule. The message never holds the value. */
export class EnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvError";
  }
}

/** Hosts the API may be reached on over plain http: a local API or the stub. */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const apiSchema = z.object({
  KNOTUM_API_URL: z
    .url({
      protocol: /^https?$/,
      error: "it must be the API's absolute http(s) URL.",
    })
    .check(
      z.refine(
        (value) => {
          // An unparsable value already fails the URL check above; zod runs this one anyway.
          if (!URL.canParse(value)) return true;
          const { protocol, hostname } = new URL(value);
          return protocol === "https:" || LOCAL_HOSTS.has(hostname);
        },
        { error: "it must use https unless the host is localhost." },
      ),
    ),
  KNOTUM_API_CLIENT_ID: z.string().check(
    z.regex(/^\S+$/, {
      error: "it must be the API client's id, without whitespace.",
    }),
  ),
  KNOTUM_API_CLIENT_SECRET: z.string(),
});

/** The knotum API the portal calls, once its secret is set. */
export type KnotumApiEnv = {
  url: string;
  clientId: string;
  clientSecret: string;
};

/** Without `knotumApi`, the API is not configured: `/login` says so (S5). */
export type ServerEnv = { knotumApi?: KnotumApiEnv };

/**
 * Parse the runtime variables. Throws `EnvError` naming each variable and its
 * rule, never the value.
 */
export function parseServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  const secret = source.KNOTUM_API_CLIENT_SECRET;
  if (!secret) return {};

  const result = apiSchema.safeParse({
    KNOTUM_API_URL: source.KNOTUM_API_URL ?? "",
    KNOTUM_API_CLIENT_ID: source.KNOTUM_API_CLIENT_ID ?? "",
    KNOTUM_API_CLIENT_SECRET: secret,
  });
  if (!result.success) {
    throw new EnvError(
      result.error.issues
        .map(
          (issue) =>
            `${String(issue.path[0])} is missing or malformed while KNOTUM_API_CLIENT_SECRET is set: ${issue.message}`,
        )
        .join(" "),
    );
  }

  return {
    knotumApi: {
      url: result.data.KNOTUM_API_URL,
      clientId: result.data.KNOTUM_API_CLIENT_ID,
      clientSecret: result.data.KNOTUM_API_CLIENT_SECRET,
    },
  };
}

let parsed: ServerEnv | undefined;

/** The runtime variables, parsed once; the only accessor for them. */
export function serverEnv(): ServerEnv {
  parsed ??= parseServerEnv();
  return parsed;
}

/**
 * The released version, inlined at build time by `next.config.ts` (the literal
 * member access is what Next replaces); `"unknown"` for a build without one.
 */
export function appVersion(): string {
  return process.env.APP_VERSION ?? "unknown";
}

/** Whether this is a production build (`next build`), inlined at build time. */
export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}
