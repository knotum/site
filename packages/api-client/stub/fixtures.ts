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

type Party = components["schemas"]["PartyListItem"];
type Subject = components["schemas"]["SubjectResponse"];
type Lesson = components["schemas"]["LessonResponse"];
type CalendarEvent = components["schemas"]["CalendarEventResponse"];

const UPDATED = "2026-11-02T09:00:00+00:00";

const student = (id: string, display_name: string): Party => ({
  id,
  type: "person",
  display_name,
  roles: ["student"],
  updated_at: UPDATED,
});

/** The students of the CRM (`GET /crm/parties?role=student`), ordered by last name as the API orders them. */
export const students = {
  jonasBecker: student("00000000-0000-4000-8000-000000000201", "Jonas Becker"),
  leaBecker: student("00000000-0000-4000-8000-000000000202", "Lea Becker"),
  timHoffmann: student("00000000-0000-4000-8000-000000000203", "Tim Hoffmann"),
  noraKlein: student("00000000-0000-4000-8000-000000000204", "Nora Klein"),
  miaSchneider: student(
    "00000000-0000-4000-8000-000000000205",
    "Mia Schneider",
  ),
  elifYilmaz: student("00000000-0000-4000-8000-000000000206", "Elif Yılmaz"),
} as const;

/** `GET /crm/subjects`, ordered by title. */
export const subjects: readonly Subject[] = [
  { id: 1, title: "Mathe" },
  { id: 2, title: "Physik" },
  { id: 3, title: "Python" },
];

/** Calendar names the import already maps to a student (`GET /billing/calendar/aliases`). */
export const calendarAliases: readonly { name: string; studentId: string }[] = [
  { name: "Nora", studentId: students.noraKlein.id },
];

/** A lesson the maintainer already ticked as held: it is not in "Noch nicht bestätigt". */
const heldLesson = (
  id: string,
  party: Party,
  subject: string,
  starts_at: string,
  minutes: number,
  calendar_state: Lesson["calendar_state"],
): Lesson => ({
  id,
  student_id: party.id,
  student_name: party.display_name,
  subject,
  starts_at,
  minutes,
  ends_at: new Date(Date.parse(starts_at) + minutes * 60_000).toISOString(),
  status: "held",
  billable: true,
  cancellation: null,
  payer_id: null,
  confirmed_at: "2026-12-07T20:00:00+00:00",
  calendar_state,
  planned_starts_at: calendar_state === "none" ? null : starts_at,
  planned_minutes: calendar_state === "none" ? null : minutes,
  rate_cents_per_hour: null,
  note: null,
  created_at: starts_at,
  updated_at: "2026-12-07T20:00:00+00:00",
});

/** The stored lessons (`GET /billing/lessons`), by start; times in UTC, Berlin is UTC+1 in December. */
export const lessons: readonly Lesson[] = [
  heldLesson(
    "00000000-0000-4000-8000-000000000401",
    students.timHoffmann,
    "Physik",
    "2026-12-01T13:00:00Z",
    60,
    "changed",
  ),
  heldLesson(
    "00000000-0000-4000-8000-000000000402",
    students.elifYilmaz,
    "Python",
    "2026-12-02T09:00:00Z",
    45,
    "vanished",
  ),
  heldLesson(
    "00000000-0000-4000-8000-000000000403",
    students.noraKlein,
    "Mathe",
    "2026-12-03T17:00:00Z",
    60,
    "changed",
  ),
  // Added by hand at the start of the ambiguous "Physik mit Becker": assigning Lea there is a duplicate.
  heldLesson(
    "00000000-0000-4000-8000-000000000404",
    students.leaBecker,
    "Physik",
    "2026-12-04T14:00:00Z",
    90,
    "none",
  ),
];

const occurrence = (
  event: Pick<CalendarEvent, "id" | "starts_at" | "ends_at" | "title_subject"> &
    Partial<CalendarEvent>,
): CalendarEvent => ({
  title_name: null,
  cancelled: false,
  reason: null,
  changed: false,
  vanished: false,
  lesson_id: null,
  last_seen_at: "2026-12-08T14:04:00+00:00",
  ...event,
});

/**
 * The calendar's occurrences the import could not turn into a lesson, or whose lesson's appointment changed
 * (`GET /billing/calendar/events`), by start.
 */
export const calendarEvents = {
  /** Tentative in the calendar after it had its lesson: flagged `changed`, the lesson stays. */
  tentative: occurrence({
    id: "00000000-0000-4000-8000-000000000301",
    starts_at: "2026-12-01T13:00:00Z",
    ends_at: "2026-12-01T14:00:00Z",
    title_subject: "Physik",
    reason: "tentative",
    changed: true,
    lesson_id: lessons[0]!.id,
  }),
  /** Gone from the calendar while its lesson stays. */
  vanished: occurrence({
    id: "00000000-0000-4000-8000-000000000302",
    starts_at: "2026-12-02T09:00:00Z",
    ends_at: "2026-12-02T09:45:00Z",
    title_subject: "Python",
    changed: true,
    vanished: true,
    lesson_id: lessons[1]!.id,
    last_seen_at: "2026-12-05T14:04:00+00:00",
  }),
  /** Moved in the calendar after its lesson was ticked. */
  changed: occurrence({
    id: "00000000-0000-4000-8000-000000000303",
    starts_at: "2026-12-03T17:30:00Z",
    ends_at: "2026-12-03T18:30:00Z",
    title_subject: "Mathe",
    changed: true,
    lesson_id: lessons[2]!.id,
  }),
  /** A family name two students share. */
  ambiguous: occurrence({
    id: "00000000-0000-4000-8000-000000000304",
    starts_at: "2026-12-04T14:00:00Z",
    ends_at: "2026-12-04T15:30:00Z",
    title_subject: "Physik",
    title_name: "Becker",
    reason: "ambiguous",
  }),
  /** A name no student and no alias carries. */
  unmatched: occurrence({
    id: "00000000-0000-4000-8000-000000000305",
    starts_at: "2026-12-07T15:00:00Z",
    ends_at: "2026-12-07T16:00:00Z",
    title_subject: "Mathe",
    title_name: "Mia S.",
    reason: "unmatched",
  }),
} as const;
