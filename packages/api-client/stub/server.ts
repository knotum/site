/**
 * The synthetic knotum API for dev and e2e: a plain HTTP server that answers
 * the contract's operations from `fixtures.ts` (AD-20). It never talks to a
 * real API. It serves what the login needs (token, `/auth/me`, revoke), the
 * navigation footer's sync status, the calendar events with their assign and
 * dismiss, the lessons and the CRM's students and subjects; a screen slice adds
 * its routes here, typed against `paths`. Writes change the stub's own copy of
 * the fixtures; `POST /__stub/reset` restores it (for e2e runs that repeat),
 * and `POST /__stub/fail-next` answers the next billing request with a 503.
 *
 *   pnpm --filter @knotum/api-client stub [--port 3901]
 *
 * prints the three `KNOTUM_API_*` values to run the portal against it.
 * Playwright starts it in-process with `startStub()`.
 */
import { randomBytes, randomUUID } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { parseArgs } from "node:util";

import type { components, paths } from "../src/schema.ts";
import {
  calendarAliases,
  calendarEvents,
  lessons,
  serviceOnlyClient,
  stubAccounts,
  stubClient,
  stubLifetimes,
  students,
  subjects,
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
type CalendarEvent = components["schemas"]["CalendarEventResponse"];
type Lesson = components["schemas"]["LessonResponse"];
type AssignBody = components["schemas"]["CalendarEventAssignRequest"];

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

/** An assign the stub received: the occurrence and the body as sent, refused or not. */
export interface StubAssignment {
  eventId: string;
  body: unknown;
}

export interface RunningStub {
  /** `http://127.0.0.1:<port>`, the value for `KNOTUM_API_URL`. */
  url: string;
  revocations: readonly StubRevocation[];
  assignments: readonly StubAssignment[];
  /** The occurrences a dismiss reached, in order. */
  dismissals: readonly string[];
  close(): Promise<void>;
}

/** The billing data a stub run writes to: a fresh copy of the fixtures. */
function billingState() {
  return {
    lessons: structuredClone(lessons) as Lesson[],
    events: structuredClone(Object.values(calendarEvents)) as CalendarEvent[],
    /** Occurrences without a lesson a dismiss took off the list. */
    dismissed: new Set<string>(),
    aliases: calendarAliases.map(({ name }) => name),
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** `limit` and `offset` of a list request, with the API's bounds; undefined when one is off them. */
function pageOf(query: URLSearchParams) {
  const limit = Number(query.get("limit") ?? 50);
  const offset = Number(query.get("offset") ?? 0);
  return Number.isInteger(limit) &&
    limit >= 1 &&
    limit <= 100 &&
    Number.isInteger(offset) &&
    offset >= 0
    ? { limit, offset }
    : undefined;
}

function page<T>(
  items: readonly T[],
  { limit, offset }: { limit: number; offset: number },
) {
  return {
    items: items.slice(offset, offset + limit),
    total: items.length,
    limit,
    offset,
  };
}

const byStart = (a: { starts_at: string }, b: { starts_at: string }) =>
  Date.parse(a.starts_at) - Date.parse(b.starts_at);

/** A boolean query filter: `true`, `false`, or absent (undefined); anything else is null. */
function flag(
  query: URLSearchParams,
  name: string,
): boolean | undefined | null {
  const value = query.get(name);
  if (value === null) return undefined;
  return value === "true" ? true : value === "false" ? false : null;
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

  /** The caller's account when it holds `scope`, else the 401 or 403 is sent and undefined returned. */
  function authorize(
    req: IncomingMessage,
    res: ServerResponse,
    scope: string,
  ): StubAccount | undefined {
    const caller = bearer(req);
    if (!caller) {
      fail(res, 401, "unauthorized");
      return undefined;
    }
    if (!caller.account?.me.scopes.includes(scope)) {
      fail(res, 403, "forbidden");
      return undefined;
    }
    return caller.account;
  }

  let billing = billingState();
  /** Set by `POST /__stub/fail-next`: the next billing request answers 503 and changes nothing. */
  let failNext = false;
  const assignments: StubAssignment[] = [];
  const dismissals: string[] = [];

  /** Waits for an assignment, or is flagged `changed` and not acknowledged since. */
  const listed = (event: CalendarEvent) =>
    (event.lesson_id === null && !billing.dismissed.has(event.id)) ||
    event.changed;

  function handleCalendarEvents(
    req: IncomingMessage,
    res: ServerResponse,
    query: URLSearchParams,
  ) {
    if (!authorize(req, res, "billing:read")) return;
    const bounds = pageOf(query);
    if (!bounds) return fail(res, 422, "validation_error");
    return send(
      res,
      200,
      page(billing.events.filter(listed).sort(byStart), bounds),
    );
  }

  /** The assign's body as the contract describes it, or undefined. */
  function assignBody(raw: string): AssignBody | undefined {
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return undefined;
    }
    if (typeof body !== "object" || body === null) return undefined;
    const { student_id, subject, minutes, alias } = body as Record<
      string,
      unknown
    >;
    const valid =
      typeof student_id === "string" &&
      UUID.test(student_id) &&
      typeof subject === "string" &&
      subject.trim().length >= 1 &&
      subject.trim().length <= 100 &&
      Number.isInteger(minutes) &&
      (minutes as number) > 0 &&
      (minutes as number) <= 1440 &&
      (minutes as number) % 15 === 0 &&
      (alias === undefined ||
        alias === null ||
        (typeof alias === "string" &&
          alias.length >= 1 &&
          alias.length <= 200));
    return valid
      ? {
          student_id,
          subject: subject.trim(),
          minutes: minutes as number,
          alias: (alias as string | null | undefined) ?? null,
        }
      : undefined;
  }

  async function handleAssign(
    req: IncomingMessage,
    res: ServerResponse,
    eventId: string,
  ) {
    if (!authorize(req, res, "billing:write")) return;
    const raw = await readBody(req);
    let sent: unknown;
    try {
      sent = JSON.parse(raw);
    } catch {
      sent = raw;
    }
    assignments.push({ eventId, body: sent });
    const event = billing.events.find((candidate) => candidate.id === eventId);
    if (!event) return fail(res, 404, "calendar_event_not_found");
    const body = assignBody(raw);
    if (!body) return fail(res, 422, "validation_error");
    const party = Object.values(students).find(
      (candidate) => candidate.id === body.student_id,
    );
    if (!party) return fail(res, 422, "unknown_student");
    if (event.lesson_id !== null) {
      return fail(res, 409, "calendar_event_already_assigned");
    }
    if (new Date(event.starts_at).getUTCSeconds() !== 0) {
      return fail(res, 422, "calendar_event_not_assignable");
    }
    if (
      billing.lessons.some(
        (lesson) =>
          lesson.student_id === party.id &&
          Date.parse(lesson.starts_at) === Date.parse(event.starts_at),
      )
    ) {
      return fail(res, 409, "lesson_already_exists");
    }
    if (body.alias && billing.aliases.includes(body.alias)) {
      return fail(res, 409, "calendar_alias_already_exists");
    }

    const now = new Date().toISOString();
    const lesson: Lesson = {
      id: randomUUID(),
      student_id: party.id,
      student_name: party.display_name,
      subject: body.subject,
      starts_at: event.starts_at,
      minutes: body.minutes,
      ends_at: new Date(
        Date.parse(event.starts_at) + body.minutes * 60_000,
      ).toISOString(),
      status: event.cancelled ? "cancelled" : "planned",
      billable: false,
      cancellation: null,
      payer_id: null,
      confirmed_at: null,
      calendar_state: "in_calendar",
      planned_starts_at: event.starts_at,
      planned_minutes: Math.round(
        (Date.parse(event.ends_at) - Date.parse(event.starts_at)) / 60_000,
      ),
      rate_cents_per_hour: null,
      note: null,
      created_at: now,
      updated_at: now,
    };
    billing.lessons.push(lesson);
    billing.lessons.sort(byStart);
    if (body.alias) billing.aliases.push(body.alias);
    event.lesson_id = lesson.id;
    event.title_name = null;
    res.setHeader("Location", `/api/v1/billing/lessons/${lesson.id}`);
    return send(res, 201, lesson);
  }

  function handleDismiss(
    req: IncomingMessage,
    res: ServerResponse,
    eventId: string,
  ) {
    if (!authorize(req, res, "billing:write")) return;
    dismissals.push(eventId);
    const event = billing.events.find((candidate) => candidate.id === eventId);
    if (!event) return fail(res, 404, "calendar_event_not_found");
    if (event.lesson_id === null) billing.dismissed.add(event.id);
    // With a lesson, the occurrence as last seen is acknowledged.
    else event.changed = false;
    return send(res, 204);
  }

  function handleLessons(
    req: IncomingMessage,
    res: ServerResponse,
    query: URLSearchParams,
  ) {
    if (!authorize(req, res, "billing:read")) return;
    const bounds = pageOf(query);
    const ended = flag(query, "ended");
    const confirmed = flag(query, "confirmed");
    if (!bounds || ended === null || confirmed === null) {
      return fail(res, 422, "validation_error");
    }
    const now = Date.now();
    const items = billing.lessons.filter(
      (lesson) =>
        (ended === undefined || Date.parse(lesson.ends_at) <= now === ended) &&
        (confirmed === undefined ||
          (lesson.confirmed_at !== null) === confirmed),
    );
    return send(res, 200, page(items, bounds));
  }

  function handleLesson(
    req: IncomingMessage,
    res: ServerResponse,
    lessonId: string,
  ) {
    if (!authorize(req, res, "billing:read")) return;
    const lesson = billing.lessons.find(
      (candidate) => candidate.id === lessonId,
    );
    return lesson ? send(res, 200, lesson) : fail(res, 404, "lesson_not_found");
  }

  function handleParties(
    req: IncomingMessage,
    res: ServerResponse,
    query: URLSearchParams,
  ) {
    if (!authorize(req, res, "crm:read")) return;
    const bounds = pageOf(query);
    if (!bounds) return fail(res, 422, "validation_error");
    const role = query.get("role");
    const type = query.get("type");
    const items = Object.values(students).filter(
      (party) =>
        (role === null || (party.roles as string[]).includes(role)) &&
        (type === null || party.type === type),
    );
    return send(res, 200, page(items, bounds));
  }

  function handleSubjects(
    req: IncomingMessage,
    res: ServerResponse,
    query: URLSearchParams,
  ) {
    if (!authorize(req, res, "crm:read")) return;
    const bounds = pageOf(query);
    if (!bounds) return fail(res, 422, "validation_error");
    return send(res, 200, page(subjects, bounds));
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

  /** The routes with a path parameter: `METHOD /path/{id}/rest` -> its handler. */
  const parameterised: [
    RegExp,
    (req: IncomingMessage, res: ServerResponse, id: string) => unknown,
  ][] = [
    [
      /^POST \/api\/v1\/billing\/calendar\/events\/([^/]+)\/assign$/,
      handleAssign,
    ],
    [
      /^POST \/api\/v1\/billing\/calendar\/events\/([^/]+)\/dismiss$/,
      handleDismiss,
    ],
    [/^GET \/api\/v1\/billing\/lessons\/([^/]+)$/, handleLesson],
  ];

  function route(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? "/", "http://stub");
    const key = `${req.method} ${url.pathname}`;
    if (failNext && url.pathname.startsWith("/api/v1/billing/")) {
      failNext = false;
      return fail(res, 503, "service_unavailable");
    }
    switch (key) {
      case "POST /api/v1/auth/token":
        return handleToken(req, res);
      case "GET /api/v1/auth/me":
        return handleMe(req, res);
      case "POST /api/v1/auth/revoke":
        return handleRevoke(req, res);
      case "GET /api/v1/billing/sync-status":
        return handleSyncStatus(req, res);
      case "GET /api/v1/billing/calendar/events":
        return handleCalendarEvents(req, res, url.searchParams);
      case "GET /api/v1/billing/lessons":
        return handleLessons(req, res, url.searchParams);
      case "GET /api/v1/crm/parties":
        return handleParties(req, res, url.searchParams);
      case "GET /api/v1/crm/subjects":
        return handleSubjects(req, res, url.searchParams);
      // Not the API's: restores the fixtures, so a repeated e2e run starts from the same data.
      case "POST /__stub/reset":
        billing = billingState();
        failNext = false;
        return send(res, 204);
      // Not the API's: a write whose outcome stays open, for the tests of that path.
      case "POST /__stub/fail-next":
        failNext = true;
        return send(res, 204);
    }
    for (const [pattern, handle] of parameterised) {
      const id = pattern.exec(key)?.[1];
      if (id !== undefined) return handle(req, res, decodeURIComponent(id));
    }
    return fail(res, 404, "not_found");
  }

  const server = createServer((req, res) => {
    const handled = route(req, res);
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
        assignments,
        dismissals,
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
