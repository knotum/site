/**
 * The synthetic knotum API for dev and e2e: a plain HTTP server that answers
 * the contract's operations from `fixtures.ts` (AD-20). It never talks to a
 * real API. It serves what the login needs (token, `/auth/me`, revoke), the
 * navigation footer's sync status, the not-confirmed lessons with the writes
 * that confirm them (L1), the calendar events with their assign and dismiss
 * (L10), the payer blocks with their summary and rows (L4), the invoice list
 * with its summary (I1), an invoice's detail and the top-up's credit account
 * with its statement (I2), an invoice's recordings (I3), the CRM's students and
 * billing's subject labels; a screen slice adds its routes here, typed
 * against `paths`. Each login works on its own copy of the lessons, events,
 * aliases and invoices, so parallel e2e specs never see each other's writes;
 * the payer blocks are read-only fixtures every login shares.
 *
 *   pnpm --filter @knotum/api-client stub [--port 3901]
 *
 * prints the three `KNOTUM_API_*` values to run the portal against it.
 * Playwright runs this file as its own `webServer` process
 * (`apps/portal/playwright.config.ts`); the logic tests start it in-process
 * with `startStub()`.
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
  calendarLessons,
  invoiceDetailOf,
  invoiceDetails,
  invoiceRefreshSucceededAt,
  billableLessons,
  billableSubjects,
  notConfirmedLessons,
  payerBlocks,
  payerBlockSummary,
  refusedLessonId,
  stubAmount,
  stubRate,
  serviceOnlyClient,
  stubAccounts,
  stubClient,
  stubLifetimes,
  stubSevdesk,
  studentList,
  syncStatus,
  topupAccount,
  topupStatement,
} from "./fixtures.ts";
import type { StubAccount } from "./fixtures.ts";
import { studentPayers, studentRates } from "./fixtures.ts";

type ErrorBody = components["schemas"]["ErrorResponse"];
type TokenBody =
  paths["/api/v1/auth/token"]["post"]["responses"][200]["content"]["application/json"];
type MeBody =
  paths["/api/v1/auth/me"]["get"]["responses"][200]["content"]["application/json"];

type SyncStatusBody =
  paths["/api/v1/billing/sync-status"]["get"]["responses"][200]["content"]["application/json"];
type Lesson = components["schemas"]["LessonResponse"];
type LessonPage =
  paths["/api/v1/billing/lessons"]["get"]["responses"][200]["content"]["application/json"];
type LessonUpdate = components["schemas"]["LessonUpdateRequest"];
type CancellationBody = components["schemas"]["CancellationRequest"];
type LessonStatus = components["schemas"]["LessonStatus"];
type CalendarEvent = components["schemas"]["CalendarEventResponse"];
type AssignBody = components["schemas"]["CalendarEventAssignRequest"];
type PayerBlockPage =
  paths["/api/v1/billing/billable-payers"]["get"]["responses"][200]["content"]["application/json"];
type BlockState = components["schemas"]["BlockState"];
type LessonQuote = components["schemas"]["LessonQuote"];
type Invoice = components["schemas"]["InvoiceResponse"];
type InvoiceView = components["schemas"]["InvoiceView"];
type InvoicePage =
  paths["/api/v1/billing/invoices"]["get"]["responses"][200]["content"]["application/json"];
type InvoiceSummary = components["schemas"]["InvoiceSummaryResponse"];
type InvoiceDetail = components["schemas"]["InvoiceDetailResponse"];
type InvoiceRefresh = components["schemas"]["InvoiceRefreshResponse"];
type InvoiceReconcile = components["schemas"]["InvoiceReconcileResponse"];
type StudentPayer = components["schemas"]["StudentPayerResponse"];

/** A login's session: it ends at a fixed time, refreshing does not extend it. */
interface Session {
  clientId: string;
  account: StubAccount;
  /** The refresh token that renews it; revoke also takes the one it replaced. */
  current: string;
  replaced?: string;
  endsAt: number;
  /** The session's own copy of the lessons: a write changes them for this login only. */
  lessons: Map<string, Lesson>;
  /** Its own copy of the calendar's occurrences, as the assigns and dismisses left them. */
  events: CalendarEvent[];
  /** Occurrences without a lesson a dismiss took off the list. */
  dismissed: Set<string>;
  aliases: string[];
  /** Its own copy of the invoices with their details, as its recordings left them. */
  invoices: Map<string, InvoiceDetail>;
}

/** An invoice's recordings (I3): the last segment of their path. */
export type StubRecordingOperation =
  | "refresh"
  | "discard"
  | "mark-cancelled"
  | "reconcile"
  | "accept-sevdesk-amount";

/** A recording the stub received: the invoice, the operation and the body as sent (the contract's carry none). */
export interface StubRecording {
  invoiceId: string;
  operation: StubRecordingOperation;
  body: string;
}

/** An answer a write gets instead of its own (`failNextWrite`). */
export interface StubFailure {
  status: number;
  code: string;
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
  assignments: readonly StubAssignment[];
  /** The occurrences a dismiss reached, in order. */
  dismissals: readonly string[];
  /** The invoice recordings the stub received, in order, refused or not. */
  recordings: readonly StubRecording[];
  /**
   * Answers the next assign or dismiss of the occurrence `id`, or the next recording of the invoice `id`, with
   * `failure` (by default a 503) and changes nothing: a write whose outcome stays open, or one the API refuses
   * after sevDesk failed (`502 sevdesk_unavailable`), for the tests of that path.
   */
  failNextWrite(id: string, failure?: StubFailure): void;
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

const LESSON_STATUSES: readonly LessonStatus[] = [
  "planned",
  "held",
  "cancelled",
  "not_held",
];

/** An assign the stub received: the occurrence and the body as sent, refused or not. */
export interface StubAssignment {
  eventId: string;
  body: unknown;
}

const BLOCK_STATES: readonly string[] = [
  "ready",
  "deferred",
  "blocked",
] satisfies readonly BlockState[];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Which invoices each view of `GET /billing/invoices` holds, by display state and flags, as the contract
 * describes `view`; the summary counts the same.
 */
const INVOICE_VIEWS: Record<InvoiceView, (invoice: Invoice) => boolean> = {
  all: () => true,
  draft: ({ display_state }) => display_state === "draft",
  open: ({ display_state }) =>
    ["open", "partly_paid", "overdue"].includes(display_state),
  overdue: ({ display_state }) => display_state === "overdue",
  paid: ({ display_state }) => display_state === "paid",
  cancelled: ({ display_state }) =>
    ["cancelled", "discarded"].includes(display_state),
  attention: (invoice) =>
    ["pending", "unknown", "needs_check"].includes(invoice.display_state) ||
    (["created", "issued"].includes(invoice.state) &&
      (invoice.drift || invoice.sevdesk_missing)) ||
    (invoice.state === "issued" &&
      invoice.kind === "topup" &&
      invoice.sevdesk_amount_differs),
};

/** An invoice as the list and the recordings send it: the detail without its positions and history. */
function invoiceOf(detail: InvoiceDetail): Invoice {
  const invoice: Partial<InvoiceDetail> = { ...detail };
  delete invoice.positions;
  delete invoice.history;
  return invoice as Invoice;
}

/** A login's invoices as the list sends them. */
const invoicesOf = (session: { invoices: Map<string, InvoiceDetail> }) =>
  [...session.invoices.values()].map(invoiceOf);

/** Newest first: by invoice date, then by when it was stored, then by id, as the API pages them. */
const newestFirst = (a: Invoice, b: Invoice) =>
  b.invoice_date.localeCompare(a.invoice_date) ||
  Date.parse(b.created_at) - Date.parse(a.created_at) ||
  b.id.localeCompare(a.id);

/** The API's search: every word in the sevDesk number, or every word in the payer's name, ignoring case. */
function matchesSearch(invoice: Invoice, q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const number = invoice.sevdesk_number?.toLowerCase() ?? "";
  const payer = invoice.payer_name.toLowerCase();
  return (
    words.every((word) => number.includes(word)) ||
    words.every((word) => payer.includes(word))
  );
}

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
      (typeof alias === "string" && alias.length >= 1 && alias.length <= 200));
  return valid
    ? {
        student_id,
        subject: subject.trim(),
        minutes: minutes as number,
        alias: (alias as string | null | undefined) ?? null,
      }
    : undefined;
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
  /** access token -> who it speaks for (`null`: the application client itself) and the login it belongs to. */
  const accessTokens = new Map<
    string,
    { clientId: string; account: StubAccount | null; session?: Session }
  >();
  /** refresh token (current or replaced) -> its session */
  const sessions = new Map<string, Session>();
  const secondsLeft = (session: Session) =>
    Math.floor((session.endsAt - Date.now()) / 1000);
  const revocations: StubRevocation[] = [];
  /** Each lesson as a write stored it, in the order of the writes, across all logins. */
  const storedLessons: Lesson[] = [];
  const assignments: StubAssignment[] = [];
  const dismissals: string[] = [];
  const recordings: StubRecording[] = [];
  /** Occurrences and invoices whose next write answers with a failure (`failNextWrite`). */
  const failing = new Map<string, StubFailure>();
  /** Answers the write with its failure when one waits for `id`, and says whether it did. */
  function failedWrite(res: ServerResponse, id: string): boolean {
    const failure = failing.get(id);
    if (!failure) return false;
    failing.delete(id);
    fail(res, failure.status, failure.code);
    return true;
  }

  /** Answers a write with the lesson it stored, and keeps a copy for `GET /__stub/stored-lessons`. */
  function stored(res: ServerResponse, lesson: Lesson) {
    storedLessons.push(structuredClone(lesson));
    send(res, 200, lesson);
  }

  function issue(
    clientId: string,
    account: StubAccount | null,
    session?: Session,
  ): TokenBody {
    const accessToken = token("stub_at");
    accessTokens.set(accessToken, { clientId, account, session });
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
      lessons: new Map(
        [...notConfirmedLessons, ...calendarLessons].map((lesson) => [
          lesson.id,
          structuredClone(lesson),
        ]),
      ),
      events: structuredClone(Object.values(calendarEvents)) as CalendarEvent[],
      dismissed: new Set(),
      aliases: calendarAliases.map(({ name }) => name),
      invoices: new Map(structuredClone([...invoiceDetails])),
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

  /**
   * The login session of a person's bearer token holding `scope`, or undefined after answering 401 or 403.
   * The billing routes need a person's token: the application client has no lessons.
   */
  function personWith(
    req: IncomingMessage,
    res: ServerResponse,
    scope: string,
  ): Session | undefined {
    const caller = bearer(req);
    if (!caller) {
      fail(res, 401, "unauthorized");
      return undefined;
    }
    if (!caller.session || !caller.account?.me.scopes.includes(scope)) {
      fail(res, 403, "forbidden");
      return undefined;
    }
    return caller.session;
  }

  /** `GET /billing/lessons` with the filters the screens use: `ended`, `confirmed`, `limit`, `offset`. */
  function handleLessons(req: IncomingMessage, res: ServerResponse, url: URL) {
    const session = personWith(req, res, "billing:read");
    if (!session) return;
    const query = url.searchParams;
    const bounds = pageOf(query);
    const ended = flag(query, "ended");
    const confirmed = flag(query, "confirmed");
    if (!bounds || ended === null || confirmed === null) {
      return fail(res, 422, "validation_error");
    }
    const now = Date.now();
    const matching = [...session.lessons.values()]
      .filter(
        (lesson) =>
          (ended === undefined ||
            Date.parse(lesson.ends_at) <= now === ended) &&
          (confirmed === undefined ||
            (lesson.confirmed_at !== null) === confirmed),
      )
      .sort(byStart);
    const body: LessonPage = page(matching, bounds);
    return send(res, 200, body);
  }

  /**
   * `GET /billing/billable-payers` (L4): the blocks in the API's order, filtered by `state`, a page at a time. The
   * blocks are fixed fixtures, the same for every login: L4 only reads them.
   */
  function handlePayerBlocks(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
  ) {
    if (!personWith(req, res, "billing:read")) return;
    const bounds = pageOf(url.searchParams);
    const state = url.searchParams.get("state");
    if (!bounds || (state !== null && !BLOCK_STATES.includes(state))) {
      return fail(res, 422, "validation_error");
    }
    const blocks = Object.values(payerBlocks).filter(
      (block) => state === null || block.state === state,
    );
    const body: PayerBlockPage = page(blocks, bounds);
    return send(res, 200, body);
  }

  function handlePayerBlockSummary(req: IncomingMessage, res: ServerResponse) {
    if (!personWith(req, res, "billing:read")) return;
    return send(res, 200, payerBlockSummary);
  }

  /**
   * `GET /billing/invoices` (I1): one view, the search `q` (2 to 200 characters), `payer_id` and `kind`, newest
   * first, a page at a time, from the login's own invoices.
   */
  function handleInvoices(req: IncomingMessage, res: ServerResponse, url: URL) {
    const session = personWith(req, res, "billing:read");
    if (!session) return;
    const query = url.searchParams;
    const bounds = pageOf(query);
    const view = (query.get("view") ?? "all") as InvoiceView;
    const q = query.get("q");
    const payerId = query.get("payer_id");
    const kind = query.get("kind");
    if (
      !bounds ||
      !Object.hasOwn(INVOICE_VIEWS, view) ||
      // The API counts characters (code points), not UTF-16 units.
      (q !== null &&
        (Array.from(q).length < 2 || Array.from(q).length > 200)) ||
      (payerId !== null && !UUID.test(payerId)) ||
      (kind !== null && kind !== "lessons" && kind !== "topup")
    ) {
      return fail(res, 422, "validation_error");
    }
    const matching = invoicesOf(session)
      .filter(
        (invoice) =>
          INVOICE_VIEWS[view](invoice) &&
          (q === null || matchesSearch(invoice, q)) &&
          (payerId === null || invoice.payer_id === payerId) &&
          (kind === null || invoice.kind === kind),
      )
      .sort(newestFirst);
    const body: InvoicePage = page(matching, bounds);
    return send(res, 200, body);
  }

  /** `GET /billing/invoices/summary` (I1): each view's count and the open sum, from the same invoices. */
  function handleInvoiceSummary(req: IncomingMessage, res: ServerResponse) {
    const session = personWith(req, res, "billing:read");
    if (!session) return;
    const invoiceList = invoicesOf(session);
    const count = (view: InvoiceView) =>
      invoiceList.filter(INVOICE_VIEWS[view]).length;
    const body: InvoiceSummary = {
      counts: {
        all: count("all"),
        draft: count("draft"),
        open: count("open"),
        overdue: count("overdue"),
        paid: count("paid"),
        cancelled: count("cancelled"),
        attention: count("attention"),
      },
      open_cents: invoiceList
        .filter(INVOICE_VIEWS.open)
        .reduce((sum, invoice) => sum + (invoice.open_cents ?? 0), 0),
      refresh_succeeded_at: invoiceRefreshSucceededAt,
      sending_enabled: false,
    };
    return send(res, 200, body);
  }

  /** `GET /billing/invoices/{id}` (I2): an invoice with its positions and history; an id off the format is a `422`. */
  function handleInvoiceDetail(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
  ) {
    const session = personWith(req, res, "billing:read");
    if (!session) return;
    if (!UUID.test(invoiceId)) return fail(res, 422, "validation_error");
    const detail = session.invoices.get(invoiceId);
    if (!detail) return fail(res, 404, "invoice_not_found");
    return send(res, 200, detail);
  }

  /**
   * An invoice recording of I3 (`POST /billing/invoices/{id}/<operation>`): kept for the tests, then the login's
   * invoice, or undefined after answering 401, 403, 404, 422 or a waiting failure. Each refusal changes nothing.
   */
  async function recorded(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
    operation: StubRecordingOperation,
  ): Promise<{ session: Session; invoice: Invoice } | undefined> {
    const session = personWith(req, res, "billing:write");
    if (!session) return undefined;
    recordings.push({ invoiceId, operation, body: await readBody(req) });
    if (!UUID.test(invoiceId)) {
      fail(res, 422, "validation_error");
      return undefined;
    }
    if (failedWrite(res, invoiceId)) return undefined;
    const detail = session.invoices.get(invoiceId);
    if (!detail) {
      fail(res, 404, "invoice_not_found");
      return undefined;
    }
    return { session, invoice: invoiceOf(detail) };
  }

  /** Stores the invoice as a recording left it, with the positions and history that follow from it. */
  function store(session: Session, invoice: Invoice): Invoice {
    session.invoices.set(invoice.id, invoiceDetailOf(invoice));
    return invoice;
  }

  /**
   * `POST /billing/invoices/{id}/refresh` (I3): reads a draft or an issued invoice from the stub's sevDesk. A draft
   * deleted there is flagged `sevdesk_missing`; otherwise a draft with drift reports its sum as different.
   */
  async function handleInvoiceRefresh(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
  ) {
    const found = await recorded(req, res, invoiceId, "refresh");
    if (!found) return;
    const { session, invoice } = found;
    if (invoice.state !== "created" && invoice.state !== "issued") {
      return fail(res, 409, "invoice_state");
    }
    if (stubSevdesk.deletedDrafts.includes(invoice.id)) {
      const body: InvoiceRefresh = {
        invoice: store(session, { ...invoice, sevdesk_missing: true }),
        differences: [],
      };
      return send(res, 200, body);
    }
    const body: InvoiceRefresh = {
      invoice: store(session, { ...invoice, sevdesk_missing: false }),
      differences: invoice.drift ? ["sum"] : [],
    };
    return send(res, 200, body);
  }

  /** `POST /billing/invoices/{id}/discard` (I3): only a draft the stub's sevDesk no longer holds. */
  async function handleInvoiceDiscard(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
  ) {
    const found = await recorded(req, res, invoiceId, "discard");
    if (!found) return;
    const { session, invoice } = found;
    if (
      invoice.state !== "created" ||
      !stubSevdesk.deletedDrafts.includes(invoice.id)
    ) {
      return fail(res, 409, "invoice_state");
    }
    const discarded: Invoice = {
      ...invoice,
      state: "discarded",
      display_state: "discarded",
      sevdesk_missing: false,
      drift: false,
    };
    return send(res, 200, store(session, discarded));
  }

  /** `POST /billing/invoices/{id}/mark-cancelled` (I3): only an issued invoice whose whole Storno sevDesk holds. */
  async function handleInvoiceMarkCancelled(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
  ) {
    const found = await recorded(req, res, invoiceId, "mark-cancelled");
    if (!found) return;
    const { session, invoice } = found;
    if (
      invoice.state !== "issued" ||
      !stubSevdesk.cancelled.includes(invoice.id)
    ) {
      return fail(res, 409, "invoice_state");
    }
    const cancelled: Invoice = {
      ...invoice,
      state: "cancelled",
      display_state: "cancelled",
      open_cents: null,
    };
    return send(res, 200, store(session, cancelled));
  }

  /**
   * `POST /billing/invoices/{id}/reconcile` (I3): a `pending` or `unknown` invoice. A young one is refused; one with
   * candidates stays as it is and lists them; one without any draft in sevDesk fails.
   */
  async function handleInvoiceReconcile(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
  ) {
    const found = await recorded(req, res, invoiceId, "reconcile");
    if (!found) return;
    const { session, invoice } = found;
    if (
      (invoice.state !== "pending" && invoice.state !== "unknown") ||
      stubSevdesk.young.includes(invoice.id)
    ) {
      return fail(res, 409, "invoice_state");
    }
    const candidates = stubSevdesk.candidates[invoice.id] ?? [];
    const body: InvoiceReconcile =
      candidates.length > 0
        ? { invoice, candidates: [...candidates] }
        : {
            invoice: store(session, {
              ...invoice,
              state: "failed",
              display_state: "failed",
            }),
            candidates: [],
          };
    return send(res, 200, body);
  }

  /** `POST /billing/invoices/{id}/accept-sevdesk-amount` (I3): an issued top-up whose sevDesk amount differs. */
  async function handleInvoiceAcceptAmount(
    req: IncomingMessage,
    res: ServerResponse,
    invoiceId: string,
  ) {
    const found = await recorded(req, res, invoiceId, "accept-sevdesk-amount");
    if (!found) return;
    const { session, invoice } = found;
    if (
      invoice.state !== "issued" ||
      invoice.kind !== "topup" ||
      !invoice.sevdesk_amount_differs
    ) {
      return fail(res, 409, "invoice_state");
    }
    const accepted: Invoice = {
      ...invoice,
      drift: false,
      sevdesk_amount_differs: false,
    };
    return send(res, 200, store(session, accepted));
  }

  /** `GET /billing/prepaid-accounts/{id}` (I2): the top-up case's credit account, the stub's only one. */
  function handlePrepaidAccount(
    req: IncomingMessage,
    res: ServerResponse,
    accountId: string,
  ) {
    if (!personWith(req, res, "billing:read")) return;
    if (!UUID.test(accountId)) return fail(res, 422, "validation_error");
    if (accountId !== topupAccount.id) {
      return fail(res, 404, "prepaid_account_not_found");
    }
    return send(res, 200, topupAccount);
  }

  /** `GET /billing/prepaid-accounts/{id}/statement` (I2): that account's statement, without voided rows. */
  function handlePrepaidStatement(
    req: IncomingMessage,
    res: ServerResponse,
    accountId: string,
  ) {
    if (!personWith(req, res, "billing:read")) return;
    if (!UUID.test(accountId)) return fail(res, 422, "validation_error");
    if (accountId !== topupStatement.account_id) {
      return fail(res, 404, "prepaid_account_not_found");
    }
    return send(res, 200, topupStatement);
  }

  /**
   * `GET /billing/billable-lessons` (L4): the open lessons by start, filtered by `payer_id` and the repeated
   * `lesson_id` (at most 100, else a `422`), a page at a time: without `limit` a block's rows past 50 are cut off,
   * as in the API.
   */
  function handleBillableLessons(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
  ) {
    if (!personWith(req, res, "billing:read")) return;
    const query = url.searchParams;
    const bounds = pageOf(query);
    const ids = query.getAll("lesson_id");
    const payerId = query.get("payer_id");
    if (
      !bounds ||
      ids.length > 100 ||
      !ids.every((id) => UUID.test(id)) ||
      (payerId !== null && !UUID.test(payerId))
    ) {
      return fail(res, 422, "validation_error");
    }
    const matching = billableLessons.filter(
      (lesson) =>
        (ids.length === 0 || ids.includes(lesson.id)) &&
        (payerId === null || lesson.payer_id === payerId),
    );
    const body: LessonPage = page(matching, bounds);
    return send(res, 200, body);
  }

  /** Waits for an assignment, or is flagged `changed` and not acknowledged since. */
  const listed = (session: Session, event: CalendarEvent) =>
    (event.lesson_id === null && !session.dismissed.has(event.id)) ||
    event.changed;

  function handleCalendarEvents(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
  ) {
    const session = personWith(req, res, "billing:read");
    if (!session) return;
    const bounds = pageOf(url.searchParams);
    if (!bounds) return fail(res, 422, "validation_error");
    const items = session.events
      .filter((event) => listed(session, event))
      .sort(byStart);
    return send(res, 200, page(items, bounds));
  }

  async function handleAssign(
    req: IncomingMessage,
    res: ServerResponse,
    eventId: string,
  ) {
    const session = personWith(req, res, "billing:write");
    if (!session) return;
    const raw = await readBody(req);
    if (failedWrite(res, eventId)) return;
    let sent: unknown;
    try {
      sent = JSON.parse(raw);
    } catch {
      sent = raw;
    }
    assignments.push({ eventId, body: sent });
    const event = session.events.find((candidate) => candidate.id === eventId);
    if (!event) return fail(res, 404, "calendar_event_not_found");
    const body = assignBody(raw);
    if (!body) return fail(res, 422, "validation_error");
    const party = studentList.find(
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
      [...session.lessons.values()].some(
        (lesson) =>
          lesson.student_id === party.id &&
          Date.parse(lesson.starts_at) === Date.parse(event.starts_at),
      )
    ) {
      return fail(res, 409, "lesson_already_exists");
    }
    if (body.alias && session.aliases.includes(body.alias)) {
      return fail(res, 409, "calendar_alias_already_exists");
    }

    const now = new Date().toISOString();
    // The lesson joins the login's own lessons, which "Noch nicht bestätigt" reads.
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
      payer_name: null,
      confirmed_at: null,
      calendar_state: "in_calendar",
      planned_starts_at: event.starts_at,
      // The appointment's length in whole minutes, also where `minutes` is null (an all-day entry).
      planned_minutes: Math.round(
        (Date.parse(event.ends_at) - Date.parse(event.starts_at)) / 60_000,
      ),
      rate_cents_per_hour: stubRate,
      rate_source: "default",
      own_rate_cents_per_hour: null,
      amount_cents: stubAmount(body.minutes),
      route: "invoice",
      invoice_id: null,
      prepaid_account_id: null,
      note: null,
      created_at: now,
      updated_at: now,
    };
    session.lessons.set(lesson.id, lesson);
    if (body.alias) session.aliases.push(body.alias);
    // With a lesson the occurrence names its student, never the title's name.
    event.lesson_id = lesson.id;
    event.student_name = party.display_name;
    event.title_name = null;
    storedLessons.push(structuredClone(lesson));
    res.setHeader("Location", `/api/v1/billing/lessons/${lesson.id}`);
    return send(res, 201, lesson);
  }

  function handleDismiss(
    req: IncomingMessage,
    res: ServerResponse,
    eventId: string,
  ) {
    const session = personWith(req, res, "billing:write");
    if (!session) return;
    if (failedWrite(res, eventId)) return;
    dismissals.push(eventId);
    const event = session.events.find((candidate) => candidate.id === eventId);
    if (!event) return fail(res, 404, "calendar_event_not_found");
    if (event.lesson_id === null) session.dismissed.add(event.id);
    // With a lesson, the occurrence as last seen is acknowledged.
    else event.changed = false;
    return send(res, 204);
  }

  function handleParties(req: IncomingMessage, res: ServerResponse, url: URL) {
    if (!personWith(req, res, "crm:read")) return;
    const query = url.searchParams;
    const bounds = pageOf(query);
    if (!bounds) return fail(res, 422, "validation_error");
    const role = query.get("role");
    const type = query.get("type");
    const items = studentList.filter(
      (party) =>
        (role === null || (party.roles as string[]).includes(role)) &&
        (type === null || party.type === type),
    );
    return send(res, 200, page(items, bounds));
  }

  /** `GET /billing/subjects`: the labels a lesson can bill. */
  function handleSubjects(req: IncomingMessage, res: ServerResponse, url: URL) {
    if (!personWith(req, res, "billing:read")) return;
    const bounds = pageOf(url.searchParams);
    if (!bounds) return fail(res, 422, "validation_error");
    return send(res, 200, page(billableSubjects, bounds));
  }

  /**
   * The lesson a write names, after the checks every write shares; undefined after answering. A body that is no
   * JSON object is a `422`, as in the API.
   */
  async function lessonToWrite(
    req: IncomingMessage,
    res: ServerResponse,
    lessonId: string,
  ): Promise<{ lesson: Lesson; body: Record<string, unknown> } | undefined> {
    const session = personWith(req, res, "billing:write");
    if (!session) return undefined;
    let body: unknown;
    try {
      body = JSON.parse(await readBody(req));
    } catch {
      body = undefined;
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      fail(res, 422, "validation_error");
      return undefined;
    }
    const lesson = session.lessons.get(lessonId);
    if (!lesson) {
      fail(res, 404, "lesson_not_found");
      return undefined;
    }
    if (lessonId === refusedLessonId) {
      fail(res, 409, "lesson_charged");
      return undefined;
    }
    return { lesson, body: body as Record<string, unknown> };
  }

  /**
   * `PATCH /billing/lessons/{id}` for the fields the screens send so far (`status`, `minutes`, `billable`); any
   * other field is a `422` here, so a screen that sends more fails against the stub until a slice serves it.
   */
  async function handleLessonUpdate(
    req: IncomingMessage,
    res: ServerResponse,
    lessonId: string,
  ) {
    const target = await lessonToWrite(req, res, lessonId);
    if (!target) return;
    const { lesson } = target;
    const body = target.body as LessonUpdate;
    const served = new Set(["status", "minutes", "billable"]);
    const { status, minutes, billable } = body;
    if (
      Object.keys(body).some((field) => !served.has(field)) ||
      (status !== undefined && !LESSON_STATUSES.includes(status)) ||
      (minutes !== undefined &&
        !(
          Number.isInteger(minutes) &&
          minutes > 0 &&
          minutes <= 1440 &&
          minutes % 15 === 0
        )) ||
      (billable !== undefined && typeof billable !== "boolean")
    ) {
      return fail(res, 422, "validation_error");
    }
    const nextStatus = status ?? lesson.status;
    // A new status sets its default `billable`; one sent along wins.
    const nextBillable =
      billable ?? (status === undefined ? lesson.billable : status === "held");
    if (
      nextBillable &&
      (nextStatus === "planned" || nextStatus === "not_held")
    ) {
      return fail(res, 422, "lesson_not_billable");
    }
    const now = new Date().toISOString();
    if (status !== undefined && status !== lesson.status) {
      lesson.cancellation = null;
    }
    lesson.status = nextStatus;
    lesson.billable = nextBillable;
    if (minutes !== undefined) {
      lesson.minutes = minutes;
      lesson.amount_cents = stubAmount(minutes);
      lesson.ends_at = new Date(
        Date.parse(lesson.starts_at) + minutes * 60_000,
      ).toISOString();
    }
    if (status === "planned") lesson.confirmed_at = null;
    else if (status !== undefined || billable !== undefined) {
      lesson.confirmed_at = now;
    }
    lesson.updated_at = now;
    return stored(res, lesson);
  }

  /** `PUT /billing/lessons/{id}/cancellation`: the API's table of kind, status, time, channel and `billable`. */
  async function handleCancellation(
    req: IncomingMessage,
    res: ServerResponse,
    lessonId: string,
  ) {
    const target = await lessonToWrite(req, res, lessonId);
    if (!target) return;
    const { lesson } = target;
    const body = target.body as CancellationBody;
    const statuses: Record<string, readonly string[]> = {
      family: ["cancelled", "not_held"],
      maintainer: ["not_held"],
      no_show: ["cancelled"],
    };
    const cancelledAt = body.cancelled_at ?? null;
    if (
      !statuses[body.kind]?.includes(body.status) ||
      (body.billable !== undefined && typeof body.billable !== "boolean") ||
      (body.billable === true && body.status !== "cancelled") ||
      (body.reason != null && body.status !== "cancelled") ||
      (body.kind === "maintainer" && cancelledAt === null) ||
      (body.kind === "no_show" &&
        (cancelledAt !== null || body.channel != null)) ||
      (cancelledAt !== null && Number.isNaN(Date.parse(cancelledAt)))
    ) {
      return fail(res, 422, "validation_error");
    }
    const minutesBefore =
      cancelledAt === null
        ? null
        : Math.floor(
            (Date.parse(lesson.starts_at) - Date.parse(cancelledAt)) / 60_000,
          );
    const notice =
      minutesBefore === null ? null : minutesBefore < 1440 ? "late" : "in_time";
    const now = new Date().toISOString();
    lesson.status = body.status;
    lesson.billable = body.billable ?? false;
    lesson.cancellation = {
      kind: body.kind,
      cancelled_at:
        cancelledAt === null ? null : new Date(cancelledAt).toISOString(),
      channel: body.channel ?? null,
      reason: body.reason ?? null,
      minutes_before: minutesBefore,
      notice,
      suggest_billable:
        body.kind === "no_show"
          ? true
          : body.kind === "maintainer"
            ? false
            : notice === null
              ? null
              : notice === "late",
    };
    lesson.confirmed_at = now;
    lesson.updated_at = now;
    return stored(res, lesson);
  }

  /** Who pays for a student now: one party, several (no payer), or the student itself. */
  function payerOf(studentId: string) {
    const student = studentList.find((party) => party.id === studentId);
    const paying = studentPayers[studentId] ?? (student ? [student] : []);
    const payer = paying.length === 1 ? paying[0]! : null;
    return { payer, ambiguous: paying.length > 1 };
  }

  /**
   * The fields `POST /billing/lessons` and its quote share, checked as the contract describes them; a string is
   * the refusal's code. A rate that is not divisible by 4 is the API's `rate_not_quarter_hour`.
   */
  function lessonFields(raw: string):
    | {
        body: Record<string, unknown>;
        studentId: string;
        startsAt: string;
        minutes: number;
        ownRate: number | null;
      }
    | string {
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return "validation_error";
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return "validation_error";
    }
    const fields = body as Record<string, unknown>;
    const { student_id, starts_at, minutes } = fields;
    const rate = fields.rate_cents_per_hour ?? null;
    const valid =
      typeof student_id === "string" &&
      UUID.test(student_id) &&
      typeof starts_at === "string" &&
      /(Z|[+-]\d{2}:\d{2})$/.test(starts_at) &&
      !Number.isNaN(Date.parse(starts_at)) &&
      new Date(starts_at).getUTCSeconds() === 0 &&
      Number.isInteger(minutes) &&
      (minutes as number) > 0 &&
      (minutes as number) <= 1440 &&
      (minutes as number) % 15 === 0 &&
      (rate === null || (Number.isInteger(rate) && (rate as number) >= 0));
    if (!valid) return "validation_error";
    if ((rate as number | null) !== null && (rate as number) % 4 !== 0) {
      return "rate_not_quarter_hour";
    }
    if (!studentList.some((party) => party.id === student_id)) {
      return "unknown_student";
    }
    return {
      body: fields,
      studentId: student_id,
      startsAt: new Date(starts_at).toISOString(),
      minutes: minutes as number,
      ownRate: rate as number | null,
    };
  }

  /** The rate a lesson takes, where it comes from and its amount, as the API resolves them. */
  function priced(studentId: string, minutes: number, ownRate: number | null) {
    const studentRate = studentRates[studentId];
    const [rate, source] =
      ownRate !== null
        ? [ownRate, "lesson" as const]
        : studentRate !== undefined
          ? [studentRate, "student" as const]
          : [stubRate, "default" as const];
    return {
      rate_cents_per_hour: rate,
      rate_source: source,
      own_rate_cents_per_hour: ownRate,
      amount_cents: Math.floor(minutes / 15) * Math.floor(rate / 4),
    };
  }

  /** `POST /billing/lessons/quote`: rate, amount and payer of a lesson not yet added; stores nothing. */
  async function handleLessonQuote(req: IncomingMessage, res: ServerResponse) {
    if (!personWith(req, res, "billing:read")) return;
    const fields = lessonFields(await readBody(req));
    if (typeof fields === "string") return fail(res, 422, fields);
    const { payer } = payerOf(fields.studentId);
    const price = priced(fields.studentId, fields.minutes, fields.ownRate);
    const quote: LessonQuote = {
      rate_cents_per_hour: price.rate_cents_per_hour,
      rate_source: price.rate_source,
      amount_cents: price.amount_cents,
      payer_id: payer?.id ?? null,
      payer_name: payer?.display_name ?? null,
      route: "invoice",
    };
    return send(res, 200, quote);
  }

  /**
   * `POST /billing/lessons`: a lesson added by hand, `planned`, or with `status` `held` ticked at once (billable,
   * its payer stored, confirmed). It joins the login's own lessons; a second one of the student at the same start
   * is `lesson_already_exists`.
   */
  async function handleLessonCreate(req: IncomingMessage, res: ServerResponse) {
    const session = personWith(req, res, "billing:write");
    if (!session) return;
    const fields = lessonFields(await readBody(req));
    if (typeof fields === "string") return fail(res, 422, fields);
    const { subject, note, status = "planned" } = fields.body;
    if (
      typeof subject !== "string" ||
      subject.trim().length < 1 ||
      subject.trim().length > 100 ||
      (note != null &&
        (typeof note !== "string" || note.length < 1 || note.length > 2000)) ||
      (status !== "planned" && status !== "held")
    ) {
      return fail(res, 422, "validation_error");
    }
    if (
      [...session.lessons.values()].some(
        (lesson) =>
          lesson.student_id === fields.studentId &&
          Date.parse(lesson.starts_at) === Date.parse(fields.startsAt),
      )
    ) {
      return fail(res, 409, "lesson_already_exists");
    }
    const student = studentList.find((party) => party.id === fields.studentId)!;
    const held = status === "held";
    const { payer } = payerOf(student.id);
    const now = new Date().toISOString();
    const lesson: Lesson = {
      id: randomUUID(),
      student_id: student.id,
      student_name: student.display_name,
      subject: subject.trim(),
      starts_at: fields.startsAt,
      minutes: fields.minutes,
      ends_at: new Date(
        Date.parse(fields.startsAt) + fields.minutes * 60_000,
      ).toISOString(),
      status,
      billable: held,
      cancellation: null,
      payer_id: held ? (payer?.id ?? null) : null,
      payer_name: held ? (payer?.display_name ?? null) : null,
      confirmed_at: held ? now : null,
      calendar_state: "none",
      planned_starts_at: null,
      planned_minutes: null,
      ...priced(student.id, fields.minutes, fields.ownRate),
      route: "invoice",
      invoice_id: null,
      prepaid_account_id: null,
      note: (note as string | null | undefined) ?? null,
      created_at: now,
      updated_at: now,
    };
    session.lessons.set(lesson.id, lesson);
    storedLessons.push(structuredClone(lesson));
    res.setHeader("Location", `/api/v1/billing/lessons/${lesson.id}`);
    return send(res, 201, lesson);
  }

  /** `GET /billing/students/{id}/payer`: who pays for the student now. */
  function handleStudentPayer(
    req: IncomingMessage,
    res: ServerResponse,
    studentId: string,
  ) {
    if (!personWith(req, res, "billing:read")) return;
    if (!studentList.some((party) => party.id === studentId)) {
      return fail(res, 404, "party_not_found");
    }
    const { payer, ambiguous } = payerOf(studentId);
    const body: StudentPayer = {
      student_id: studentId,
      payer_id: payer?.id ?? null,
      ambiguous,
      sevdesk_contact_linked: !ambiguous,
      manual_billing: false,
    };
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
    [/^PATCH \/api\/v1\/billing\/lessons\/([^/]+)$/, handleLessonUpdate],
    [
      /^PUT \/api\/v1\/billing\/lessons\/([^/]+)\/cancellation$/,
      handleCancellation,
    ],
    [/^GET \/api\/v1\/billing\/students\/([^/]+)\/payer$/, handleStudentPayer],
    [/^GET \/api\/v1\/billing\/invoices\/([^/]+)$/, handleInvoiceDetail],
    [
      /^POST \/api\/v1\/billing\/invoices\/([^/]+)\/refresh$/,
      handleInvoiceRefresh,
    ],
    [
      /^POST \/api\/v1\/billing\/invoices\/([^/]+)\/discard$/,
      handleInvoiceDiscard,
    ],
    [
      /^POST \/api\/v1\/billing\/invoices\/([^/]+)\/mark-cancelled$/,
      handleInvoiceMarkCancelled,
    ],
    [
      /^POST \/api\/v1\/billing\/invoices\/([^/]+)\/reconcile$/,
      handleInvoiceReconcile,
    ],
    [
      /^POST \/api\/v1\/billing\/invoices\/([^/]+)\/accept-sevdesk-amount$/,
      handleInvoiceAcceptAmount,
    ],
    [
      /^GET \/api\/v1\/billing\/prepaid-accounts\/([^/]+)$/,
      handlePrepaidAccount,
    ],
    [
      /^GET \/api\/v1\/billing\/prepaid-accounts\/([^/]+)\/statement$/,
      handlePrepaidStatement,
    ],
  ];

  function route(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url ?? "/", "http://stub");
    const key = `${req.method} ${url.pathname}`;
    switch (key) {
      case "POST /api/v1/auth/token":
        return handleToken(req, res);
      case "GET /api/v1/auth/me":
        return handleMe(req, res);
      case "POST /api/v1/auth/revoke":
        return handleRevoke(req, res);
      case "GET /api/v1/billing/sync-status":
        return handleSyncStatus(req, res);
      case "GET /api/v1/billing/lessons":
        return handleLessons(req, res, url);
      case "GET /api/v1/billing/billable-payers":
        return handlePayerBlocks(req, res, url);
      case "GET /api/v1/billing/billable-payers/summary":
        return handlePayerBlockSummary(req, res);
      case "GET /api/v1/billing/billable-lessons":
        return handleBillableLessons(req, res, url);
      case "GET /api/v1/billing/invoices":
        return handleInvoices(req, res, url);
      case "GET /api/v1/billing/invoices/summary":
        return handleInvoiceSummary(req, res);
      case "GET /api/v1/billing/calendar/events":
        return handleCalendarEvents(req, res, url);
      case "GET /api/v1/crm/parties":
        return handleParties(req, res, url);
      case "GET /api/v1/billing/subjects":
        return handleSubjects(req, res, url);
      case "POST /api/v1/billing/lessons":
        return handleLessonCreate(req, res);
      case "POST /api/v1/billing/lessons/quote":
        return handleLessonQuote(req, res);
      // Not in the contract: what the writes stored, for the e2e to check (synthetic data only).
      case "GET /__stub/stored-lessons":
        return send(res, 200, storedLessons);
    }
    for (const [pattern, handle] of parameterised) {
      const id = pattern.exec(key)?.[1];
      if (id === undefined) continue;
      let decoded: string;
      try {
        decoded = decodeURIComponent(id);
      } catch {
        // A malformed percent-escape names no resource.
        return fail(res, 404, "not_found");
      }
      return handle(req, res, decoded);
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
        recordings,
        failNextWrite: (
          id,
          failure = { status: 503, code: "service_unavailable" },
        ) => {
          failing.set(id, failure);
        },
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
