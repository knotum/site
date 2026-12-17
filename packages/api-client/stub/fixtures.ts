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
type Lesson = components["schemas"]["LessonResponse"];
type BillableSubject = components["schemas"]["BillableSubject"];
type CalendarEvent = components["schemas"]["CalendarEventResponse"];

const student = (id: string, display_name: string): Party => ({
  id,
  type: "person",
  display_name,
  roles: ["student"],
  updated_at: "2026-11-02T09:00:00+00:00",
});

/** The students of the CRM (`GET /crm/parties?role=student`), which the lessons and the calendar name. */
export const students = {
  leaBecker: student("00000000-0000-4000-8000-000000000201", "Lea Becker"),
  jonasBecker: student("00000000-0000-4000-8000-000000000202", "Jonas Becker"),
  elifYilmaz: student("00000000-0000-4000-8000-000000000203", "Elif Yılmaz"),
  timHoffmann: student("00000000-0000-4000-8000-000000000204", "Tim Hoffmann"),
  miaWagner: student("00000000-0000-4000-8000-000000000205", "Mia Wagner"),
  noahKlein: student("00000000-0000-4000-8000-000000000206", "Noah Klein"),
  noraKlein: student("00000000-0000-4000-8000-000000000207", "Nora Klein"),
  miaSchneider: student(
    "00000000-0000-4000-8000-000000000208",
    "Mia Schneider",
  ),
} as const;

/** `GET /crm/parties?role=student`: ordered by last name, as the API orders them. */
export const studentList: readonly Party[] = [
  students.jonasBecker,
  students.leaBecker,
  students.timHoffmann,
  students.noahKlein,
  students.noraKlein,
  students.miaSchneider,
  students.miaWagner,
  students.elifYilmaz,
];

/** The `student_id` and `student_name` of a lesson of `party`. */
const of = (party: Party) => ({
  student_id: party.id,
  student_name: party.display_name,
});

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
    ...of(students.leaBecker),
    subject: "Physik",
    starts_at: "2026-12-07T15:00:00+00:00",
    minutes: 90,
    ends_at: "2026-12-07T16:30:00+00:00",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000302",
    ...of(students.jonasBecker),
    subject: "Mathe",
    starts_at: "2026-12-08T13:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-08T14:00:00+00:00",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000303",
    ...of(students.elifYilmaz),
    subject: "Python",
    starts_at: "2026-12-04T09:00:00+00:00",
    minutes: 45,
    ends_at: "2026-12-04T09:45:00+00:00",
    status: "cancelled",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000304",
    ...of(students.timHoffmann),
    subject: "Physik",
    starts_at: "2026-12-03T13:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-03T14:00:00+00:00",
    calendar_state: "vanished",
  }),
  importedLesson({
    id: "00000000-0000-4000-8000-000000000305",
    ...of(students.miaWagner),
    subject: "Deutsch",
    starts_at: "2026-12-07T16:00:00+00:00",
    minutes: 60,
    ends_at: "2026-12-07T17:00:00+00:00",
    calendar_state: "changed",
  }),
  importedLesson({
    id: refusedLessonId,
    ...of(students.noahKlein),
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
    ...of(students.timHoffmann),
    subject: "Physik",
    starts_at: "2026-10-20T13:00:00+00:00",
    minutes: 60,
    ends_at: "2026-10-20T14:00:00+00:00",
    status: "held",
  }),
  billable: true,
  confirmed_at: "2026-10-20T14:05:00+00:00",
  payer_id: students.timHoffmann.id,
  payer_name: students.timHoffmann.display_name,
  prepaid_account_id: closedAccountId,
};

/**
 * `GET /billing/subjects`: the subject labels with a sevDesk part, alphabetically. A lesson with one of them never
 * meets `subject_without_part` at the invoice preview.
 */
export const billableSubjects: readonly BillableSubject[] = [
  { label: "Deutsch" },
  { label: "Englisch" },
  { label: "Mathe" },
  { label: "Physik" },
  { label: "Python" },
];

/** Calendar names the import already maps to a student (`GET /billing/calendar/aliases`). */
export const calendarAliases: readonly { name: string; studentId: string }[] = [
  { name: "Nora", studentId: students.noraKlein.id },
];

/** A lesson of the calendar region the maintainer already ticked as held: not in "Noch nicht bestätigt". */
function heldLesson(
  id: string,
  party: Party,
  subject: string,
  starts_at: string,
  minutes: number,
  calendar_state: Lesson["calendar_state"],
): Lesson {
  return {
    ...importedLesson({
      id,
      ...of(party),
      subject,
      starts_at,
      minutes,
      ends_at: new Date(Date.parse(starts_at) + minutes * 60_000).toISOString(),
      status: "held",
      calendar_state,
    }),
    billable: true,
    confirmed_at: "2026-12-07T20:00:00+00:00",
    ...(calendar_state === "none"
      ? { planned_starts_at: null, planned_minutes: null }
      : {}),
  };
}

/** The lessons of the calendar region's occurrences, ids 04xx (L1's are 03xx); times in UTC. */
export const calendarLessons: readonly Lesson[] = [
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
  // Its cancellation was taken back and the lesson ticked as held; Outlook still says "Abgesagt".
  heldLesson(
    "00000000-0000-4000-8000-000000000405",
    students.miaWagner,
    "Deutsch",
    "2026-12-02T16:00:00Z",
    60,
    "changed",
  ),
];

/** The `lesson_id` and `student_name` of an occurrence with `lesson`. */
const ofLesson = (lesson: Lesson) => ({
  lesson_id: lesson.id,
  student_name: lesson.student_name,
});

const occurrence = (
  event: Pick<
    CalendarEvent,
    "id" | "starts_at" | "ends_at" | "title_subject" | "minutes"
  > &
    Partial<CalendarEvent>,
): CalendarEvent => ({
  title_name: null,
  student_name: null,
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
 * (`GET /billing/calendar/events`), by start; ids 05xx.
 */
export const calendarEvents = {
  /** Tentative in the calendar after it had its lesson: flagged `changed`, the lesson stays. */
  tentative: occurrence({
    id: "00000000-0000-4000-8000-000000000501",
    starts_at: "2026-12-01T13:00:00Z",
    ends_at: "2026-12-01T14:00:00Z",
    title_subject: "Physik",
    minutes: 60,
    reason: "tentative",
    changed: true,
    ...ofLesson(calendarLessons[0]!),
  }),
  /** Gone from the calendar while its lesson stays. */
  vanished: occurrence({
    id: "00000000-0000-4000-8000-000000000502",
    starts_at: "2026-12-02T09:00:00Z",
    ends_at: "2026-12-02T09:45:00Z",
    title_subject: "Python",
    minutes: 45,
    changed: true,
    vanished: true,
    ...ofLesson(calendarLessons[1]!),
    last_seen_at: "2026-12-05T14:04:00+00:00",
  }),
  /** Moved in the calendar after its lesson was ticked. */
  changed: occurrence({
    id: "00000000-0000-4000-8000-000000000503",
    starts_at: "2026-12-03T17:30:00Z",
    ends_at: "2026-12-03T18:30:00Z",
    title_subject: "Mathe",
    minutes: 60,
    changed: true,
    ...ofLesson(calendarLessons[2]!),
  }),
  /** Still "Abgesagt" in the calendar after its lesson's cancellation was taken back. */
  stillCancelled: occurrence({
    id: "00000000-0000-4000-8000-000000000506",
    starts_at: "2026-12-02T16:00:00Z",
    ends_at: "2026-12-02T17:00:00Z",
    title_subject: "Deutsch",
    minutes: 60,
    cancelled: true,
    changed: true,
    ...ofLesson(calendarLessons[4]!),
  }),
  /** A family name two students share. */
  ambiguous: occurrence({
    id: "00000000-0000-4000-8000-000000000504",
    starts_at: "2026-12-04T14:00:00Z",
    ends_at: "2026-12-04T15:30:00Z",
    title_subject: "Physik",
    minutes: 90,
    title_name: "Becker",
    reason: "ambiguous",
  }),
  /** A name no student and no alias carries. */
  unmatched: occurrence({
    id: "00000000-0000-4000-8000-000000000505",
    starts_at: "2026-12-07T15:00:00Z",
    ends_at: "2026-12-07T16:00:00Z",
    title_subject: "Mathe",
    minutes: 60,
    title_name: "Mia S.",
    reason: "unmatched",
  }),
} as const;

/** Parties that pay for students (`pays_for` in the CRM) and are no students themselves; ids 06xx. */
export const payers = {
  sandraSchneider: {
    id: "00000000-0000-4000-8000-000000000601",
    display_name: "Sandra Schneider",
  },
  katrinBecker: {
    id: "00000000-0000-4000-8000-000000000602",
    display_name: "Katrin Becker",
  },
  janKlein: {
    id: "00000000-0000-4000-8000-000000000603",
    display_name: "Jan Klein",
  },
  evaKlein: {
    id: "00000000-0000-4000-8000-000000000604",
    display_name: "Eva Klein",
  },
} as const;

type Payer = (typeof payers)[keyof typeof payers];

/**
 * Who pays for a student (`GET /billing/students/{id}/payer`, the quote's payer): one party, or two (`ambiguous`,
 * the Klein children); a student not listed pays for themselves.
 */
export const studentPayers: Readonly<Record<string, readonly Payer[]>> = {
  [students.miaSchneider.id]: [payers.sandraSchneider],
  [students.leaBecker.id]: [payers.katrinBecker],
  [students.jonasBecker.id]: [payers.katrinBecker],
  [students.noahKlein.id]: [payers.janKlein, payers.evaKlein],
  [students.noraKlein.id]: [payers.janKlein, payers.evaKlein],
};

/** A student's own rate in cents per hour; every other lesson without an own rate takes `stubRate`. */
export const studentRates: Readonly<Record<string, number>> = {
  [students.miaSchneider.id]: 3000,
};
