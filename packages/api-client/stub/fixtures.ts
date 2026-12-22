/**
 * The synthetic data the stub serves and component tests read. Nothing here
 * is real: example.test addresses, made-up ids, passwords and a client secret
 * that open nothing but this stub. A screen slice adds its data here.
 */
import type { components } from "../src/schema.ts";

type Me = components["schemas"]["MeResponse"];

/** The application client the portal logs in with, as the stub knows it. */
export const stubClient = {
  clientId: "portal-stub",
  clientSecret: "stub-secret-not-real",
} as const;

/**
 * An application client that may use only `client_credentials`, as the website's form will: a password login
 * with it answers `unauthorized_client`.
 */
export const serviceOnlyClient = {
  clientId: "service-stub",
  clientSecret: "stub-service-secret-not-real",
} as const;

export interface StubAccount {
  username: string;
  password: string;
  /** Locked after failed logins: every password login answers `invalid_grant`, the right password too. */
  locked?: true;
  me: Omit<Me, "client_id" | "principal_type">;
}

/** The admin of goal 1: role `admin` with the billing scopes. */
export const adminAccount: StubAccount = {
  username: "admin@example.test",
  password: "stub-admin-password",
  me: {
    user_id: "00000000-0000-4000-8000-000000000001",
    party_id: "00000000-0000-4000-8000-000000000101",
    roles: ["admin"],
    scopes: ["billing:read", "billing:write", "crm:read"],
  },
};

/** An account without the admin role: its login must look like a wrong password. */
export const tutorAccount: StubAccount = {
  username: "tutor@example.test",
  password: "stub-tutor-password",
  me: {
    user_id: "00000000-0000-4000-8000-000000000002",
    party_id: "00000000-0000-4000-8000-000000000102",
    roles: ["tutor"],
    scopes: ["crm:read:own"],
  },
};

/** Holds the admin's scopes without the admin role: only the portal's role check stops it. */
export const scopedTutorAccount: StubAccount = {
  username: "scoped-tutor@example.test",
  password: "stub-scoped-tutor-password",
  me: {
    user_id: "00000000-0000-4000-8000-000000000003",
    party_id: "00000000-0000-4000-8000-000000000103",
    roles: ["tutor"],
    scopes: ["billing:read", "billing:write", "crm:read"],
  },
};

/** An admin locked by the API after failed logins: looks like a wrong password. */
export const lockedAdminAccount: StubAccount = {
  username: "locked-admin@example.test",
  password: "stub-locked-admin-password",
  locked: true,
  me: { ...adminAccount.me, user_id: "00000000-0000-4000-8000-000000000004" },
};

export const stubAccounts: readonly StubAccount[] = [
  adminAccount,
  tutorAccount,
  scopedTutorAccount,
  lockedAdminAccount,
];

/** Token lifetimes the stub answers with, in seconds. */
export const stubLifetimes = {
  accessToken: 300,
  session: 8 * 60 * 60,
} as const;

/**
 * What `GET /billing/sync-status` answers: the calendar imported at 15:04 Berlin time on the fixtures' "today"
 * (a winter date, UTC+1); sevDesk's payment state never ran.
 */
export const syncStatus: components["schemas"]["SyncStatusResponse"] = {
  calendar_import: {
    source: "calendar_import",
    succeeded_at: "2026-12-08T14:04:00+00:00",
    attempted_at: "2026-12-08T14:04:00+00:00",
    failure: null,
    counts: null,
  },
  invoice_refresh: {
    source: "invoice_refresh",
    succeeded_at: null,
    attempted_at: null,
    failure: null,
    counts: null,
  },
};

type Lesson = components["schemas"]["LessonResponse"];

/** The default rate the stub prices every lesson at, in cents per hour. */
export const stubRate = 4000;

/** A lesson's amount at the stub's rate, as the API computes it: `minutes // 15 * (rate_cents_per_hour // 4)`. */
export const stubAmount = (minutes: number) =>
  Math.floor(minutes / 15) * Math.floor(stubRate / 4);

/** A lesson as the import made it from its appointment: planned, nobody confirmed it, no payer stored yet. */
function importedLesson(
  lesson: Pick<
    Lesson,
    | "id"
    | "student_id"
    | "student_name"
    | "subject"
    | "starts_at"
    | "minutes"
    | "ends_at"
  > &
    Partial<Pick<Lesson, "status" | "calendar_state">>,
): Lesson {
  return {
    status: "planned",
    calendar_state: "in_calendar",
    billable: false,
    cancellation: null,
    payer_id: null,
    payer_name: null,
    confirmed_at: null,
    planned_starts_at: lesson.starts_at,
    planned_minutes: lesson.minutes,
    rate_cents_per_hour: stubRate,
    rate_source: "default",
    own_rate_cents_per_hour: null,
    amount_cents: stubAmount(lesson.minutes),
    route: "invoice",
    invoice_id: null,
    prepaid_account_id: null,
    note: null,
    created_at: "2026-11-30T05:00:00+00:00",
    updated_at: "2026-11-30T05:00:00+00:00",
    ...lesson,
  };
}

/**
 * The lesson the stub refuses every write to with `lesson_charged`, as the API does for a lesson an invoice
 * charged meanwhile: the screen's API error.
 */
export const refusedLessonId = "00000000-0000-4000-8000-000000000306";

/**
 * Ended lessons nobody confirmed yet (`GET /billing/lessons?ended=true&confirmed=false`), in the week before the
 * fixtures' "today" (Tuesday, 2026-12-08; Berlin is UTC+1 then): two planned ones, one the import made
 * `cancelled` from "Abgesagt", one whose appointment vanished, one whose appointment changed, and the refused one.
 * Each stub login gets its own copy, so a write in one session leaves the next login's list whole.
 */
export const notConfirmedLessons: readonly Lesson[] = [
  importedLesson({
    id: "00000000-0000-4000-8000-000000000301",
    student_id: "00000000-0000-4000-8000-000000000201",
    student_name: "Lea Becker",
    subject: "Physik",
    starts_at: "2026-12-07T15:00:00+00:00",
    minutes: 90,
    ends_at: "2026-12-07T16:30:00+00:00",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000302",
    student_id: "00000000-0000-4000-8000-000000000202",
    student_name: "Jonas Becker",
    subject: "Mathe",
    starts_at: "2026-12-08T13:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-08T14:00:00+00:00",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000303",
    student_id: "00000000-0000-4000-8000-000000000203",
    student_name: "Elif Yılmaz",
    subject: "Python",
    starts_at: "2026-12-04T09:00:00+00:00",
    minutes: 45,
    ends_at: "2026-12-04T09:45:00+00:00",
    status: "cancelled",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000304",
    student_id: "00000000-0000-4000-8000-000000000204",
    student_name: "Tim Hoffmann",
    subject: "Physik",
    starts_at: "2026-12-03T13:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-03T14:00:00+00:00",
    calendar_state: "vanished",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000305",
    student_id: "00000000-0000-4000-8000-000000000205",
    student_name: "Mia Wagner",
    subject: "Deutsch",
    starts_at: "2026-12-07T16:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-07T17:00:00+00:00",
    calendar_state: "changed",
  }),
  importedLesson({
    id: refusedLessonId,
    student_id: "00000000-0000-4000-8000-000000000206",
    student_name: "Noah Klein",
    subject: "Englisch",
    starts_at: "2026-12-01T14:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-01T15:00:00+00:00",
  }),
];

/** A credit account the maintainer closed: the API refuses every write that would change a charge on it. */
export const closedAccountId = "00000000-0000-4000-8000-000000000809";

/** A held lesson charged to the closed account: a write that would change the charge is `prepaid_account_closed`. */
export const settledLesson: Lesson = {
  ...importedLesson({
    id: "00000000-0000-4000-8000-000000000309",
    student_id: "00000000-0000-4000-8000-000000000204",
    student_name: "Tim Hoffmann",
    subject: "Physik",
    starts_at: "2026-10-20T13:00:00+00:00",
    minutes: 60,
    ends_at: "2026-10-20T14:00:00+00:00",
    status: "held",
  }),
  billable: true,
  confirmed_at: "2026-10-20T14:05:00+00:00",
  payer_id: "00000000-0000-4000-8000-000000000204",
  payer_name: "Tim Hoffmann",
  prepaid_account_id: closedAccountId,
};
