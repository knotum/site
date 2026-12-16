/**
 * The synthetic knotum API for dev and e2e: a plain HTTP server that answers
 * the contract's operations from `fixtures.ts` (AD-20). It never talks to a
 * real API. So far it serves what the login needs (token, `/auth/me`,
 * revoke) and the navigation footer's sync status; a screen slice adds its routes here, typed against `paths`.
 *
 *   pnpm --filter @knotum/api-client stub [--port 3901]
 *
 * prints the three `KNOTUM_API_*` values to run the portal against it.
 * Playwright starts it in-process with `startStub()`.
 */
import { randomBytes } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { parseArgs } from "node:util";

import type { components, paths } from "../src/schema.ts";
import {
  serviceOnlyClient,
  stubAccounts,
  stubClient,
  stubLifetimes,
  syncStatus,
} from "./fixtures.ts";
import type { StubAccount } from "./fixtures.ts";

type ErrorBody = components["schemas"]["ErrorResponse"];
type TokenBody =
  paths["/api/v1/auth/token"]["post"]["responses"][200]["content"]["application/json"];
type MeBody =
  paths["/api/v1/auth/me"]["get"]["responses"][200]["content"]["application/json"];

type SyncStatusBody =
  paths["/api/v1/billing/sync-status"]["get"]["responses"][200]["content"]["application/json"];

/** A login's session: it ends at a fixed time, refreshing does not extend it. */
interface Session {
  clientId: string;
  account: StubAccount;
  /** The refresh token that renews it; revoke also takes the one it replaced. */
  current: string;
  replaced?: string;
  endsAt: number;
}

/** A revoke the stub received: which client sent it and whether it ended a session. */
export interface StubRevocation {
  clientId: string;
  ended: boolean;
}

export interface RunningStub {
  /** `http://127.0.0.1:<port>`, the value for `KNOTUM_API_URL`. */
  url: string;
  revocations: readonly StubRevocation[];
  close(): Promise<void>;
}

const token = (prefix: string) =>
  `${prefix}_${randomBytes(24).toString("base64url")}`;

function send(res: ServerResponse, status: number, body?: unknown): void {
  if (body === undefined) {
    res.writeHead(status).end();
    return;
  }
  res
    .writeHead(status, { "Content-Type": "application/json" })
    .end(JSON.stringify(body));
}

/** The token endpoint's error bodies, word for word as the API sends them (its `auth/errors.py`). */
const TOKEN_ERROR_DETAILS: Record<string, string> = {
  unauthorized_client: "Client may not use this grant",
  invalid_scope: "Invalid requested scope",
  invalid_grant: "Invalid credentials or refresh token",
  unsupported_grant_type: "Unsupported grant_type",
  invalid_client: "Invalid client credentials",
  invalid_request: "A required parameter is missing",
};

function fail(res: ServerResponse, status: number, code: string): void {
  const body: ErrorBody = {
    code,
    detail: TOKEN_ERROR_DETAILS[code] ?? `stub: ${code}`,
  };
  // The API asks for the client's credentials again, as RFC 6750 does for a bearer realm.
  if (code === "invalid_client") res.setHeader("WWW-Authenticate", "Bearer");
  send(res, status, body);
}

/** The stub's application clients and the grants each may use. */
const CLIENTS = [
  {
    ...stubClient,
    grants: ["client_credentials", "password", "refresh_token"],
  },
  { ...serviceOnlyClient, grants: ["client_credentials"] },
];

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * The client of a token request: HTTP Basic wins over the form, as in the API;
 * a Basic header the API cannot read leaves no client (`invalid_client`).
 */
function tokenClient(req: IncomingMessage, form: URLSearchParams) {
  const [scheme, encoded] = (req.headers.authorization ?? "").split(" ");
  if (scheme?.toLowerCase() === "basic") {
    const decoded = Buffer.from(encoded ?? "", "base64").toString("utf8");
    const at = decoded.indexOf(":");
    return at < 0
      ? null
      : { id: decoded.slice(0, at), secret: decoded.slice(at + 1) };
  }
  return { id: form.get("client_id"), secret: form.get("client_secret") };
}

export function startStub({
  port = 0,
  host = "127.0.0.1",
}: { port?: number; host?: string } = {}): Promise<RunningStub> {
  /** access token -> who it speaks for (`null`: the application client itself). */
  const accessTokens = new Map<
    string,
    { clientId: string; account: StubAccount | null }
  >();
  /** refresh token (current or replaced) -> its session */
  const sessions = new Map<string, Session>();
  const secondsLeft = (session: Session) =>
    Math.floor((session.endsAt - Date.now()) / 1000);
  const revocations: StubRevocation[] = [];

  function issue(
    clientId: string,
    account: StubAccount | null,
    session?: Session,
  ): TokenBody {
    const accessToken = token("stub_at");
    accessTokens.set(accessToken, { clientId, account });
    return {
      access_token: accessToken,
      token_type: "bearer",
      expires_in: stubLifetimes.accessToken,
      scope: account ? account.me.scopes.join(" ") : "auth:users:login",
      ...(session && {
        refresh_token: session.current,
        refresh_expires_in: secondsLeft(session),
      }),
    };
  }

  function openSession(clientId: string, account: StubAccount): TokenBody {
    const session: Session = {
      clientId,
      account,
      current: token("stub_rt"),
      endsAt: Date.now() + stubLifetimes.session * 1000,
    };
    sessions.set(session.current, session);
    return issue(clientId, account, session);
  }

  function endSession(session: Session): void {
    sessions.delete(session.current);
    if (session.replaced) sessions.delete(session.replaced);
  }

  const bearer = (req: IncomingMessage) => {
    const [scheme, value] = (req.headers.authorization ?? "").split(" ");
    return scheme?.toLowerCase() === "bearer" && value
      ? accessTokens.get(value)
      : undefined;
  };

  async function handleToken(req: IncomingMessage, res: ServerResponse) {
    const form = new URLSearchParams(await readBody(req));
    const credentials = tokenClient(req, form);
    const client = CLIENTS.find(
      (candidate) =>
        candidate.clientId === credentials?.id &&
        candidate.clientSecret === credentials.secret,
    );
    if (!client) return fail(res, 401, "invalid_client");
    const grant = form.get("grant_type");
    if (grant === null) return fail(res, 422, "invalid_request");
    if (CLIENTS.every((known) => !known.grants.includes(grant))) {
      return fail(res, 400, "unsupported_grant_type");
    }
    if (!client.grants.includes(grant)) {
      return fail(res, 400, "unauthorized_client");
    }
    switch (grant) {
      case "client_credentials":
        return send(res, 200, issue(client.clientId, null));
      case "password": {
        const username = form.get("username");
        const password = form.get("password");
        if (!username || !password) return fail(res, 422, "invalid_request");
        const account = stubAccounts.find(
          (candidate) =>
            candidate.username === username &&
            candidate.password === password &&
            !candidate.locked,
        );
        if (!account) return fail(res, 400, "invalid_grant");
        // A scope the account does not hold is refused after the password, as in the API.
        const requested = (form.get("scope") ?? "").split(" ").filter(Boolean);
        if (requested.some((scope) => !account.me.scopes.includes(scope))) {
          return fail(res, 400, "invalid_scope");
        }
        return send(res, 200, openSession(client.clientId, account));
      }
      case "refresh_token": {
        const presented = form.get("refresh_token") ?? "";
        const session = sessions.get(presented);
        if (
          !session ||
          session.current !== presented ||
          session.clientId !== client.clientId ||
          secondsLeft(session) <= 0
        ) {
          return fail(res, 400, "invalid_grant");
        }
        // Rotate: the presented token stops renewing, revoke still takes it.
        if (session.replaced) sessions.delete(session.replaced);
        session.replaced = presented;
        session.current = token("stub_rt");
        sessions.set(session.current, session);
        return send(res, 200, issue(client.clientId, session.account, session));
      }
    }
  }

  function handleMe(req: IncomingMessage, res: ServerResponse) {
    const caller = bearer(req);
    if (!caller) return fail(res, 401, "unauthorized");
    const me: MeBody = caller.account
      ? {
          ...caller.account.me,
          client_id: caller.clientId,
          principal_type: "user",
        }
      : {
          client_id: caller.clientId,
          principal_type: "application",
          user_id: null,
          party_id: null,
          roles: [],
          scopes: ["auth:users:login"],
        };
    return send(res, 200, me);
  }

  function handleSyncStatus(req: IncomingMessage, res: ServerResponse) {
    const caller = bearer(req);
    if (!caller) return fail(res, 401, "unauthorized");
    if (!caller.account?.me.scopes.includes("billing:read")) {
      return fail(res, 403, "forbidden");
    }
    const body: SyncStatusBody = syncStatus;
    return send(res, 200, body);
  }

  async function handleRevoke(req: IncomingMessage, res: ServerResponse) {
    const caller = bearer(req);
    if (!caller) return fail(res, 401, "unauthorized");
    if (caller.account) return fail(res, 403, "forbidden");
    let refreshToken: unknown;
    try {
      refreshToken = (
        JSON.parse(await readBody(req)) as { refresh_token?: unknown }
      ).refresh_token;
    } catch {
      return fail(res, 422, "validation_error");
    }
    if (typeof refreshToken !== "string")
      return fail(res, 422, "validation_error");
    // Only a session this client opened ends; the answer is the same either way.
    const session = sessions.get(refreshToken);
    const ended = session?.clientId === caller.clientId;
    if (session && ended) endSession(session);
    revocations.push({ clientId: caller.clientId, ended });
    return send(res, 204);
  }

  const server = createServer((req, res) => {
    const route = `${req.method} ${new URL(req.url ?? "/", "http://stub").pathname}`;
    const handled =
      route === "POST /api/v1/auth/token"
        ? handleToken(req, res)
        : route === "GET /api/v1/auth/me"
          ? handleMe(req, res)
          : route === "POST /api/v1/auth/revoke"
            ? handleRevoke(req, res)
            : route === "GET /api/v1/billing/sync-status"
              ? handleSyncStatus(req, res)
              : fail(res, 404, "not_found");
    Promise.resolve(handled).catch(() => {
      if (!res.headersSent) fail(res, 500, "internal_error");
      else res.destroy();
    });
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const { port: bound } = server.address() as AddressInfo;
      resolve({
        url: `http://${host}:${bound}`,
        revocations,
        close: () =>
          new Promise((done, failed) =>
            server.close((error) => (error ? failed(error) : done())),
          ),
      });
    });
  });
}

if (import.meta.main) {
  const { values } = parseArgs({
    options: { port: { type: "string", default: "3901" } },
  });
  const stub = await startStub({ port: Number(values.port) });
  console.log(
    [
      `[api-client] stub API on ${stub.url} (synthetic data, stub/fixtures.ts)`,
      `KNOTUM_API_URL=${stub.url}`,
      `KNOTUM_API_CLIENT_ID=${stubClient.clientId}`,
      `KNOTUM_API_CLIENT_SECRET=${stubClient.clientSecret}`,
    ].join("\n"),
  );
}
