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
type SubjectPart = components["schemas"]["SubjectPartResponse"];
type SevdeskPart = components["schemas"]["SevdeskPartResponse"];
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
 * Ended lessons nobody confirmed yet (`GET /billing/lessons?holdable=true&confirmed=false`), in the
 * week before the fixtures' "today" (Tuesday, 2026-12-08; Berlin is UTC+1 then): two planned ones, one the import
 * made `cancelled` from "Abgesagt", one whose appointment vanished, one whose appointment changed, and the refused
 * one; each login adds `upcomingLesson`. Each stub login gets its own copy, so a write in one session leaves the
 * next login's list whole.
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
 * The one not-confirmed lesson that has not started yet, relative to the clock: it starts 20 minutes after `now`
 * (the login), on the whole minute, so it falls in the API's held window (knotum/api SF2-8: a lesson is held from 30
 * minutes before its start). "Noch nicht bestätigt" lists it and takes "Gehalten"; Ben Schulz is no CRM student,
 * so no other row of L1 shares the name.
 */
export const upcomingLesson = (now: number): Lesson => {
  const startsAt = Math.ceil((now + 20 * 60_000) / 60_000) * 60_000;
  return importedLesson({
    id: "00000000-0000-4000-8000-000000000307",
    ...of(benSchulz),
    subject: "Mathe",
    starts_at: new Date(startsAt).toISOString(),
    minutes: 60,
    ends_at: new Date(startsAt + 60 * 60_000).toISOString(),
  });
};

/** `GET /billing/sevdesk-parts`: the parts of the synthetic sevDesk account, by name. */
export const sevdeskParts: readonly SevdeskPart[] = [
  { id: "7001", name: "Nachhilfe Deutsch" },
  { id: "7002", name: "Nachhilfe Englisch" },
  { id: "7006", name: "Nachhilfe Latein" },
  { id: "7003", name: "Nachhilfe Mathe" },
  { id: "7004", name: "Nachhilfe Physik" },
  { id: "7005", name: "Nachhilfe Python" },
];

/**
 * `GET /billing/subject-parts`: the CRM's subjects by title with their parts (L12). "Latein" has none, so its lesson is
 * `subject_without_part` and `GET /billing/subjects` leaves it out; the part of "Python" is linked and listed.
 */
export const subjectParts: readonly SubjectPart[] = [
  { subject_id: 1, title: "Deutsch", part_id: "7001" },
  { subject_id: 2, title: "Englisch", part_id: "7002" },
  { subject_id: 3, title: "Latein", part_id: null },
  { subject_id: 4, title: "Mathe", part_id: "7003" },
  { subject_id: 5, title: "Physik", part_id: "7004" },
  { subject_id: 6, title: "Python", part_id: "7005" },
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
  /** An authority that pays a BuT student's lessons and is billed by hand (route `manual`). */
  landratsamt: {
    id: "00000000-0000-4000-8000-000000000605",
    display_name: "Landratsamt Musterkreis",
  },
  petraSchulz: {
    id: "00000000-0000-4000-8000-000000000606",
    display_name: "Petra Schulz",
  },
  thomasWagner: {
    id: "00000000-0000-4000-8000-000000000607",
    display_name: "Thomas Wagner",
  },
  monikaWagner: {
    id: "00000000-0000-4000-8000-000000000608",
    display_name: "Monika Wagner",
  },
  /** A prepaid family whose credit is too little for its open lesson (L11). */
  monikaFischer: {
    id: "00000000-0000-4000-8000-000000000609",
    display_name: "Monika Fischer",
  },
} as const;

/** A student of the blocks the CRM's student list does not name: a prepaid family's child. */
export const benSchulz = student(
  "00000000-0000-4000-8000-000000000209",
  "Ben Schulz",
);

/** A student of the blocks the CRM's student list does not name: the child of a prepaid family with little credit. */
export const lenaFischer = student(
  "00000000-0000-4000-8000-000000000211",
  "Lena Fischer",
);

/**
 * A student of the blocks the CRM's student list does not name, who pays for himself: his block is ready, but its
 * preview turns up a blocker (`previewBlockers`), as when a subject lost its sevDesk part since the block was read.
 */
export const paulNeumann = student(
  "00000000-0000-4000-8000-000000000210",
  "Paul Neumann",
);

type Payer = (typeof payers)[keyof typeof payers];

/**
 * Who pays for a student (`GET /billing/students/{id}/payer`, the quote's payer): one party, or two (`ambiguous`,
 * the Klein children, Mia Wagner); a student not listed pays for themselves.
 */
export const studentPayers: Readonly<Record<string, readonly Payer[]>> = {
  [students.miaSchneider.id]: [payers.sandraSchneider],
  [students.leaBecker.id]: [payers.katrinBecker],
  [students.jonasBecker.id]: [payers.katrinBecker],
  [students.noahKlein.id]: [payers.janKlein, payers.evaKlein],
  [students.noraKlein.id]: [payers.janKlein, payers.evaKlein],
  [students.miaWagner.id]: [payers.thomasWagner, payers.monikaWagner],
  [students.timHoffmann.id]: [payers.landratsamt],
  [benSchulz.id]: [payers.petraSchulz],
  [lenaFischer.id]: [payers.monikaFischer],
};

/** A student's own rate in cents per hour; every other lesson without an own rate takes `stubRate`. */
export const studentRates: Readonly<Record<string, number>> = {
  [students.miaSchneider.id]: 3000,
};

type PayerBlock = components["schemas"]["PayerBlockResponse"];
type PayerBlockSummary = components["schemas"]["PayerBlockSummaryResponse"];

/** A party as a block or a lesson names its payer. */
const payerOf = (party: { id: string; display_name: string }) => ({
  payer_id: party.id,
  payer_name: party.display_name,
});

/** The payers of the blocks (`payer_id`, `payer_name`), from `payers`: the student payer read names the same. */
const blockPayers = {
  sandraSchneider: payerOf(payers.sandraSchneider),
  katrinBecker: payerOf(payers.katrinBecker),
  landratsamt: payerOf(payers.landratsamt),
  petraSchulz: payerOf(payers.petraSchulz),
  thomasWagner: payerOf(payers.thomasWagner),
  monikaFischer: payerOf(payers.monikaFischer),
  /** A student who pays for herself: her party is her own payer. */
  elifYilmaz: payerOf(students.elifYilmaz),
  paulNeumann: payerOf(paulNeumann),
} as const;

/**
 * An open lesson (`GET /billing/billable-lessons`): ended, ticked and billable, with its stored payer, not charged
 * yet; ids 07xx.
 */
function openLesson(
  lesson: Pick<Lesson, "id" | "subject" | "starts_at" | "minutes"> &
    Partial<Pick<Lesson, "status" | "cancellation" | "route">>,
  party: Party,
  payer: { payer_id: string | null; payer_name: string | null },
  plannedMinutes = lesson.minutes,
): Lesson {
  return {
    ...importedLesson({
      ...lesson,
      ...of(party),
      ends_at: new Date(
        Date.parse(lesson.starts_at) + lesson.minutes * 60_000,
      ).toISOString(),
    }),
    status: lesson.status ?? "held",
    billable: true,
    confirmed_at: "2026-12-08T14:00:00+00:00",
    planned_minutes: plannedMinutes,
    // A student's own rate prices the lesson as the API would; the others take the default.
    ...(studentRates[party.id] === undefined
      ? {}
      : {
          rate_cents_per_hour: studentRates[party.id]!,
          rate_source: "student" as const,
          amount_cents:
            Math.floor(lesson.minutes / 15) *
            Math.floor(studentRates[party.id]! / 4),
        }),
    ...payer,
  };
}

/** The open lessons, by start; each block's `lesson_ids` name them (`payerBlocks`). */
export const billableLessons: readonly Lesson[] = [
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000741",
      subject: "Physik",
      starts_at: "2026-11-26T13:00:00Z",
      minutes: 60,
      route: "manual",
    },
    students.timHoffmann,
    blockPayers.landratsamt,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000751",
      subject: "Mathe",
      starts_at: "2026-11-30T15:00:00Z",
      minutes: 60,
      route: "prepaid",
    },
    benSchulz,
    blockPayers.petraSchulz,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000771",
      subject: "Deutsch",
      starts_at: "2026-11-30T16:00:00Z",
      minutes: 60,
    },
    students.miaWagner,
    blockPayers.thomasWagner,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000711",
      subject: "Mathe",
      starts_at: "2026-12-01T13:00:00Z",
      minutes: 60,
    },
    students.jonasBecker,
    blockPayers.katrinBecker,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000712",
      subject: "Physik",
      starts_at: "2026-12-02T14:00:00Z",
      minutes: 90,
    },
    students.leaBecker,
    blockPayers.katrinBecker,
  ),
  // Stored without a payer while Lea had two; the CRM names one now, so "Neu ermitteln" stores Katrin Becker (L2).
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000762",
      subject: "Physik",
      starts_at: "2026-12-02T16:30:00Z",
      minutes: 60,
    },
    students.leaBecker,
    { payer_id: null, payer_name: null },
  ),
  // The same payer on its other route: a second block of the payer and the student (A-B19).
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000713",
      subject: "Mathe",
      starts_at: "2026-12-03T14:00:00Z",
      minutes: 60,
      route: "manual",
    },
    students.jonasBecker,
    blockPayers.katrinBecker,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000772",
      subject: "Deutsch",
      starts_at: "2026-12-03T16:00:00Z",
      minutes: 60,
    },
    students.miaWagner,
    blockPayers.thomasWagner,
  ),
  // A family's late cancellation, billed: the row's chip reads "Absage < 24 h".
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000721",
      subject: "Mathe",
      starts_at: "2026-12-04T16:00:00Z",
      minutes: 60,
      status: "cancelled",
      cancellation: {
        kind: "family",
        cancelled_at: "2026-12-04T09:30:00Z",
        channel: "whatsapp",
        reason: null,
        minutes_before: 390,
        notice: "late",
        suggest_billable: true,
      },
    },
    students.miaSchneider,
    blockPayers.sandraSchneider,
  ),
  // A prepaid family's lesson its credit does not cover: settling it leaves a negative balance (L11).
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000752",
      subject: "Englisch",
      starts_at: "2026-12-05T10:00:00Z",
      minutes: 60,
      route: "prepaid",
    },
    lenaFischer,
    blockPayers.monikaFischer,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000731",
      subject: "Python",
      starts_at: "2026-12-07T09:00:00Z",
      minutes: 45,
    },
    students.elifYilmaz,
    blockPayers.elifYilmaz,
  ),
  // Longer than planned, and its student has two payers, so none is stored: the block without a payer.
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000761",
      subject: "Mathe",
      starts_at: "2026-12-07T17:00:00Z",
      minutes: 90,
    },
    students.noraKlein,
    { payer_id: null, payer_name: null },
    60,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000732",
      subject: "Python",
      starts_at: "2026-12-08T09:00:00Z",
      minutes: 45,
    },
    students.elifYilmaz,
    blockPayers.elifYilmaz,
  ),
  openLesson(
    {
      id: "00000000-0000-4000-8000-000000000781",
      subject: "Latein",
      starts_at: "2026-12-08T10:00:00Z",
      minutes: 60,
    },
    paulNeumann,
    blockPayers.paulNeumann,
  ),
];

const lessonIds = (...suffixes: string[]) =>
  suffixes.map((suffix) => `00000000-0000-4000-8000-000000000${suffix}`);

const studentOf = (party: Party) => ({
  id: party.id,
  name: party.display_name,
});

function block(
  fields: Pick<PayerBlock, "lesson_ids" | "students" | "total_cents"> &
    Partial<PayerBlock>,
): PayerBlock {
  return {
    payer_id: null,
    payer_name: null,
    route: "invoice",
    lesson_count: fields.lesson_ids.length,
    next_lesson_on: null,
    until_next_lesson: null,
    deferred_until: null,
    prepaid_account_id: null,
    state: "ready",
    blockers: [],
    warnings: [],
    ...fields,
  };
}

type PrepaidAccount = components["schemas"]["PrepaidAccountResponse"];

/**
 * The open credit accounts the `prepaid` blocks are settled to (`POST /billing/prepaid-accounts/{id}/settle`, L11),
 * with the balance before any settle; ids 08xx. The Schulz family's credit (its top-up invoice is
 * `invoiceCases.topup`, its statement `topupStatement`) covers its open lesson, the Fischer
 * family's does not, so settling it leaves a negative balance, which the API never refuses.
 */
export const prepaidAccounts = {
  schulz: {
    id: "00000000-0000-4000-8000-000000000801",
    payer_id: payers.petraSchulz.id,
    payer_name: payers.petraSchulz.display_name,
    opened_on: "2026-11-01",
    closed_on: null,
    default_topup_cents: 40000,
    note: null,
    balance_cents: 28000,
    students: [studentOf(benSchulz)],
    topup_pending: false,
    low_credit: false,
    hours_left: "7",
  },
  fischer: {
    id: "00000000-0000-4000-8000-000000000802",
    payer_id: payers.monikaFischer.id,
    payer_name: payers.monikaFischer.display_name,
    opened_on: "2026-11-15",
    closed_on: null,
    default_topup_cents: 16000,
    note: null,
    balance_cents: 1000,
    students: [studentOf(lenaFischer)],
    topup_pending: false,
    low_credit: true,
    hours_left: "0.25",
  },
} as const satisfies Record<string, PrepaidAccount>;

/**
 * `GET /billing/billable-payers`: the open lessons as blocks, ordered by each block's oldest lesson (L4's check).
 * The Becker family's `total_cents` differs from the sum of its rows' `amount_cents` (10000) on purpose: the
 * screen must show the API's sum, never add its rows up (AD-03, L4's acceptance).
 */
export const payerBlocks = {
  /** BuT: route `manual` is `blocked`, and its deferral still shows. */
  but: block({
    ...blockPayers.landratsamt,
    route: "manual",
    students: [studentOf(students.timHoffmann)],
    lesson_ids: lessonIds("741"),
    total_cents: 4000,
    next_lesson_on: "2026-12-10",
    until_next_lesson: "2026-12-10",
    deferred_until: "2026-12-31",
    state: "blocked",
    blockers: [{ code: "manual_payer", lesson_ids: lessonIds("741") }],
  }),
  /** A credit account's lessons: route `prepaid` is `blocked` and names the account it is settled to. */
  prepaid: block({
    ...blockPayers.petraSchulz,
    route: "prepaid",
    prepaid_account_id: prepaidAccounts.schulz.id,
    students: [studentOf(benSchulz)],
    lesson_ids: lessonIds("751"),
    total_cents: 4000,
    state: "blocked",
    blockers: [{ code: "prepaid_payer", lesson_ids: lessonIds("751") }],
  }),
  /**
   * A lesson stored without a payer whose student has one payer now: "Neu ermitteln" moves it into the family's
   * block (L2).
   */
  resolvable: block({
    students: [studentOf(students.leaBecker)],
    lesson_ids: lessonIds("762"),
    total_cents: 4000,
    next_lesson_on: "2026-12-09",
    state: "blocked",
    blockers: [{ code: "payer_missing", lesson_ids: lessonIds("762") }],
  }),
  /** Deferred, with a blocker that waits: the CRM names two payers now, though the lessons stored one. */
  deferred: block({
    ...blockPayers.thomasWagner,
    students: [studentOf(students.miaWagner)],
    lesson_ids: lessonIds("771", "772"),
    total_cents: 8000,
    next_lesson_on: "2026-12-10",
    until_next_lesson: "2026-12-10",
    deferred_until: "2026-12-11",
    state: "deferred",
    blockers: [
      { code: "payer_ambiguous", lesson_ids: lessonIds("771", "772") },
    ],
  }),
  /** A family with two children; one lesson's payer changed in the CRM since it was stored. */
  family: block({
    ...blockPayers.katrinBecker,
    students: [studentOf(students.jonasBecker), studentOf(students.leaBecker)],
    lesson_ids: lessonIds("711", "712"),
    total_cents: 10500,
    next_lesson_on: "2026-12-09",
    until_next_lesson: "2026-12-09",
    warnings: [{ code: "payer_changed", lesson_ids: lessonIds("712") }],
  }),
  /** The family's payer once more, on route `manual`: one payer's second block, for the same child. */
  familyManual: block({
    ...blockPayers.katrinBecker,
    route: "manual",
    students: [studentOf(students.jonasBecker)],
    lesson_ids: lessonIds("713"),
    total_cents: 4000,
    next_lesson_on: "2026-12-09",
    until_next_lesson: "2026-12-09",
    state: "blocked",
    blockers: [{ code: "manual_payer", lesson_ids: lessonIds("713") }],
  }),
  /** A payer without a sevDesk contact: blocked. */
  noContact: block({
    ...blockPayers.sandraSchneider,
    students: [studentOf(students.miaSchneider)],
    lesson_ids: lessonIds("721"),
    total_cents: 3000,
    next_lesson_on: "2026-12-11",
    until_next_lesson: "2026-12-11",
    state: "blocked",
    blockers: [{ code: "no_sevdesk_contact", lesson_ids: lessonIds("721") }],
  }),
  /** A second credit account's lessons, which its balance does not cover: settling them leaves it negative (L11). */
  prepaidLow: block({
    ...blockPayers.monikaFischer,
    route: "prepaid",
    prepaid_account_id: prepaidAccounts.fischer.id,
    students: [studentOf(lenaFischer)],
    lesson_ids: lessonIds("752"),
    total_cents: 4000,
    state: "blocked",
    blockers: [{ code: "prepaid_payer", lesson_ids: lessonIds("752") }],
  }),
  /** A student who pays for herself. */
  selfPaying: block({
    ...blockPayers.elifYilmaz,
    students: [studentOf(students.elifYilmaz)],
    lesson_ids: lessonIds("731", "732"),
    total_cents: 6000,
    next_lesson_on: "2026-12-11",
    until_next_lesson: "2026-12-11",
  }),
  /** A third ready block, whose preview turns up a blocker the block does not show (`previewBlockers`; L8). */
  latin: block({
    ...blockPayers.paulNeumann,
    students: [studentOf(paulNeumann)],
    lesson_ids: lessonIds("781"),
    total_cents: 4000,
  }),
  /**
   * A lesson without a stored payer: its own block under its student, never deferrable. Its student still has two
   * payers, so "Neu ermitteln" stores none and the block stays blocked (L2).
   */
  noPayer: block({
    students: [studentOf(students.noraKlein)],
    lesson_ids: lessonIds("761"),
    total_cents: 6000,
    next_lesson_on: "2026-12-14",
    state: "blocked",
    blockers: [
      { code: "payer_ambiguous", lesson_ids: lessonIds("761") },
      { code: "payer_missing", lesson_ids: lessonIds("761") },
    ],
  }),
} as const;

/**
 * The blockers the preview finds that no block shows: a ready block turning up a blocker since it was read (L8's
 * check). The stub's preview adds them to the blocks' own.
 */
export const previewBlockers: readonly components["schemas"]["PreviewBlockerItem"][] =
  [{ code: "subject_without_part", lesson_ids: lessonIds("781") }];

/**
 * `GET /billing/billable-payers/summary` of the blocks given, as the API counts and sums them: counts count blocks,
 * except the not-confirmed lessons, which are the fixtures'.
 */
export function summaryOf(blocks: readonly PayerBlock[]): PayerBlockSummary {
  const inState = (state: PayerBlock["state"]) =>
    blocks.filter((listed) => listed.state === state);
  const sum = (list: PayerBlock[]) =>
    list.reduce((total, listed) => total + listed.total_cents, 0);
  return {
    ready_count: inState("ready").length,
    ready_total_cents: sum(inState("ready")),
    deferred_count: inState("deferred").length,
    deferred_total_cents: sum(inState("deferred")),
    blocked_count: inState("blocked").length,
    unconfirmed_count: notConfirmedLessons.length,
  };
}

/** The summary of the fixtures' blocks: what every login starts from. */
export const payerBlockSummary = summaryOf(Object.values(payerBlocks));

type Invoice = components["schemas"]["InvoiceResponse"];

/** An invoice's id: 0000000100nn and up, apart from every other fixture's. */
const invoiceId = (n: number) =>
  `00000000-0000-4000-8000-${String(10000 + n).padStart(12, "0")}`;

/** A payer whose name outruns the recipient column (I1's check); the CRM's name of a BuT authority. */
export const longNamedPayer = {
  id: "00000000-0000-4000-8000-000000000690",
  display_name:
    "Landratsamt Musterkreis, Amt für Soziales, Bildung und Teilhabe, Abteilung Lernförderung",
} as const;

/** An issued invoice of lessons, unpaid and not due yet, its lessons on its invoice date; `fields` make it what a case needs. */
function invoice(
  n: number,
  payer: { id: string; display_name: string },
  fields: Partial<Invoice> & Pick<Invoice, "invoice_date">,
): Invoice {
  const total = fields.total_cents ?? 8000;
  return {
    id: invoiceId(n),
    state: "issued",
    display_state: "open",
    payer_id: payer.id,
    payer_name: payer.display_name,
    sevdesk_invoice_id: String(90000 + n),
    sevdesk_number: `RE-${2000 + n}`,
    kind: "lessons",
    prepaid_account_id: null,
    delivery_from: fields.invoice_date,
    delivery_until: null,
    lesson_count: 2,
    topup_minutes: null,
    hours_total: null,
    total_cents: total,
    sevdesk_total_cents: total,
    drift: false,
    sevdesk_amount_differs: false,
    unpaid_over_14_days: false,
    sevdesk_missing: false,
    paid_cents: 0,
    open_cents: total,
    due_on: null,
    created_at: `${fields.invoice_date}T17:00:00+00:00`,
    ...fields,
  };
}

/** Not yet issued: no number, nothing paid or open as sevDesk reports it. */
const unissued = {
  sevdesk_invoice_id: null,
  sevdesk_number: null,
  sevdesk_total_cents: null,
  paid_cents: null,
  open_cents: null,
  due_on: null,
} as const;

/**
 * One invoice of each display state the list can show (I1's check), each the API's own: a top-up, the flags, a
 * part payment and a recipient too long for its column. The views count them as `GET /billing/invoices` selects.
 */
export const invoiceCases = {
  open: invoice(1, payers.katrinBecker, {
    invoice_date: "2026-12-07",
    due_on: "2026-12-21",
    total_cents: 10500,
    open_cents: 10500,
  }),
  draft: invoice(2, payers.evaKlein, {
    ...unissued,
    state: "created",
    display_state: "draft",
    invoice_date: "2026-12-08",
    total_cents: 6000,
  }),
  draftWithDrift: invoice(3, payers.sandraSchneider, {
    ...unissued,
    state: "created",
    display_state: "draft",
    invoice_date: "2026-12-08",
    sevdesk_invoice_id: "90003",
    /** A number sevDesk gave the draft, not final before the invoice is issued: the admin shows none (I2). */
    sevdesk_number: "RE-2003",
    total_cents: 3000,
    sevdesk_total_cents: 3500,
    drift: true,
  }),
  pending: invoice(4, payers.thomasWagner, {
    ...unissued,
    state: "pending",
    display_state: "pending",
    invoice_date: "2026-12-08",
  }),
  unknown: invoice(5, payers.janKlein, {
    ...unissued,
    state: "unknown",
    display_state: "unknown",
    invoice_date: "2026-12-08",
  }),
  failed: invoice(6, students.elifYilmaz, {
    ...unissued,
    state: "failed",
    display_state: "failed",
    invoice_date: "2026-12-07",
  }),
  overdue: invoice(7, payers.thomasWagner, {
    display_state: "overdue",
    invoice_date: "2026-11-20",
    due_on: "2026-12-04",
    total_cents: 6000,
    open_cents: 6000,
  }),
  /** Overdue after a part payment: the open amount is what is left. */
  overduePartlyPaid: invoice(8, payers.sandraSchneider, {
    display_state: "overdue",
    invoice_date: "2026-11-24",
    due_on: "2026-12-07",
    lesson_count: 3,
    total_cents: 9000,
    paid_cents: 3000,
    open_cents: 6000,
  }),
  partlyPaid: invoice(9, payers.janKlein, {
    display_state: "partly_paid",
    invoice_date: "2026-11-26",
    due_on: "2026-12-10",
    lesson_count: 3,
    total_cents: 9000,
    paid_cents: 6000,
    open_cents: 3000,
  }),
  longRecipient: invoice(10, longNamedPayer, {
    invoice_date: "2026-11-27",
    due_on: "2026-12-27",
    lesson_count: 4,
    total_cents: 16000,
    open_cents: 16000,
  }),
  needsCheck: invoice(11, payers.evaKlein, {
    display_state: "needs_check",
    invoice_date: "2026-11-25",
    due_on: "2026-12-09",
    open_cents: null,
  }),
  /** A top-up whose credit differs from sevDesk's sum. */
  topup: invoice(12, payers.petraSchulz, {
    kind: "topup",
    prepaid_account_id: prepaidAccounts.schulz.id,
    invoice_date: "2026-11-25",
    due_on: "2026-12-09",
    lesson_count: 0,
    topup_minutes: 600,
    hours_total: "10",
    total_cents: 40000,
    sevdesk_total_cents: 38000,
    sevdesk_amount_differs: true,
    open_cents: 38000,
  }),
  /** Issued, then deleted in sevDesk. */
  sevdeskMissing: invoice(13, payers.katrinBecker, {
    invoice_date: "2026-11-23",
    due_on: "2026-12-07",
    sevdesk_missing: true,
    display_state: "needs_check",
    open_cents: null,
  }),
  paid: invoice(14, students.elifYilmaz, {
    display_state: "paid",
    invoice_date: "2026-11-23",
    due_on: "2026-12-07",
    total_cents: 5250,
    sevdesk_total_cents: 5250,
    paid_cents: 5250,
    open_cents: 0,
  }),
  cancelled: invoice(15, payers.katrinBecker, {
    state: "cancelled",
    display_state: "cancelled",
    invoice_date: "2026-11-18",
    due_on: "2026-12-02",
    open_cents: null,
  }),
  discarded: invoice(16, payers.evaKlein, {
    ...unissued,
    state: "discarded",
    display_state: "discarded",
    invoice_date: "2026-11-17",
  }),
} as const;

/** The payers of the paid invoices, in turn. */
const paidPayers = [
  payers.sandraSchneider,
  payers.katrinBecker,
  payers.janKlein,
  payers.thomasWagner,
  payers.petraSchulz,
  students.elifYilmaz,
] as const;

/** 300 paid invoices before the cases, one a day back from 2026-11-16: with the cases, seven pages of 50. */
const paidInvoices: readonly Invoice[] = Array.from({ length: 300 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 10, 16 - i)).toISOString().slice(0, 10);
  return invoice(100 + i, paidPayers[i % paidPayers.length]!, {
    display_state: "paid",
    invoice_date: date,
    due_on: new Date(Date.UTC(2026, 10, 30 - i)).toISOString().slice(0, 10),
    sevdesk_number: `RE-${1800 - i}`,
    paid_cents: 8000,
    open_cents: 0,
  });
});

/** `GET /billing/invoices`: every invoice the API created, in no order; the stub orders and selects them. */
export const invoiceList: readonly Invoice[] = [
  ...Object.values(invoiceCases),
  ...paidInvoices,
];

/** When the stub's invoice refresh last succeeded: 09:00 in Berlin. */
export const invoiceRefreshSucceededAt = "2026-12-08T08:00:00+00:00";

type InvoiceDetail = components["schemas"]["InvoiceDetailResponse"];
type InvoicePosition = components["schemas"]["InvoicePositionResponse"];
type InvoiceHistoryEntry = components["schemas"]["InvoiceHistoryEntryResponse"];
type PrepaidStatement = components["schemas"]["PrepaidStatementResponse"];
type StatementRow = components["schemas"]["PrepaidStatementRow"];

/** The child whose lessons each invoice's payer pays (`studentPayers` the other way round); a student pays her own. */
const childOf: Readonly<Record<string, Party>> = {
  [payers.sandraSchneider.id]: students.miaSchneider,
  [payers.katrinBecker.id]: students.leaBecker,
  [payers.janKlein.id]: students.noahKlein,
  [payers.evaKlein.id]: students.noraKlein,
  [payers.thomasWagner.id]: students.miaWagner,
  [payers.petraSchulz.id]: benSchulz,
  [longNamedPayer.id]: students.timHoffmann,
  [students.elifYilmaz.id]: students.elifYilmaz,
};

/** The charges that stopped counting: those of a failed, discarded or cancelled invoice. */
const VOIDED_STATES: readonly Invoice["state"][] = [
  "failed",
  "discarded",
  "cancelled",
];

/** A lesson's start as a position's description names it: "07.12.2026, 16:00". */
const sentStart = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  dateStyle: "medium",
  timeStyle: "short",
});

/**
 * An invoice's positions as the API froze them: a lesson invoice's `lesson_count` lessons of 60 minutes on its
 * `delivery_from`, an hour apart from 15:00 UTC, whose amounts add up to `total_cents` (the first takes the
 * remainder); a top-up's one position of its child's credit.
 */
function positionsOf(invoice: Invoice): InvoicePosition[] {
  const child = childOf[invoice.payer_id]!;
  if (invoice.kind === "topup") {
    return [
      {
        lesson_id: null,
        student_id: child.id,
        student_name: child.display_name,
        starts_at: null,
        minutes: invoice.topup_minutes!,
        subject: "Mathe",
        part_name: "Vorkasse",
        description: `Vorkasse ${child.display_name} Mathe`,
        amount_cents: invoice.total_cents,
        voided_at: null,
      },
    ];
  }
  const count = invoice.lesson_count;
  const share = Math.floor(invoice.total_cents / count);
  return Array.from({ length: count }, (_, i) => {
    const startsAt = `${invoice.delivery_from}T${15 + i}:00:00+00:00`;
    return {
      lesson_id: `00000000-0000-4000-8000-${String(200000 + Number(invoice.id.slice(-5)) * 10 + i).padStart(12, "0")}`,
      student_id: child.id,
      student_name: child.display_name,
      starts_at: startsAt,
      minutes: 60,
      subject: "Mathe",
      part_name: "Nachhilfe",
      description: `Termin ${sentStart.format(new Date(startsAt))} Uhr`,
      amount_cents: share + (i === 0 ? invoice.total_cents - share * count : 0),
      voided_at: null,
    };
  });
}

/** What an invoice's stored columns say, in the contract's order: created, sent, partly paid, paid, overdue, the end. */
function historyOf(invoice: Invoice): InvoiceHistoryEntry[] {
  const entry = (
    event: InvoiceHistoryEntry["event"],
    fields: Partial<InvoiceHistoryEntry> = {},
  ): InvoiceHistoryEntry => ({
    event,
    at: null,
    on: null,
    paid_cents: null,
    ...fields,
  });
  const history = [entry("created", { at: invoice.created_at })];
  const issued =
    invoice.state === "issued" ||
    (invoice.state === "cancelled" && invoice.sevdesk_number !== null);
  if (issued) {
    history.push(
      entry("sent", { at: `${invoice.invoice_date}T18:00:00+00:00` }),
    );
  }
  const paid = invoice.paid_cents ?? 0;
  if (invoice.display_state === "paid") {
    history.push(
      entry("paid", { on: invoice.due_on, paid_cents: invoice.paid_cents }),
    );
  } else if (issued && paid > 0) {
    history.push(entry("partly_paid", { paid_cents: invoice.paid_cents }));
  }
  if (invoice.display_state === "overdue") {
    history.push(entry("overdue", { on: invoice.due_on }));
  }
  if (invoice.state === "cancelled" || invoice.state === "discarded") {
    history.push(
      entry(invoice.state, { at: `${invoice.invoice_date}T20:00:00+00:00` }),
    );
  }
  return history;
}

/** The position of a lesson a login's create charged (L5), as the preview priced it. */
export const positionOf = (lesson: Lesson): InvoicePosition => ({
  lesson_id: lesson.id,
  student_id: lesson.student_id,
  student_name: lesson.student_name,
  starts_at: lesson.starts_at,
  minutes: lesson.minutes,
  subject: lesson.subject,
  part_name: `Nachhilfe ${lesson.subject}`,
  description: `Termin ${sentStart.format(new Date(lesson.starts_at))} Uhr`,
  amount_cents: lesson.amount_cents,
  voided_at: null,
});

/**
 * An invoice's detail, also after a recording: its positions, the fixtures' own unless given, voided once its
 * charges stopped counting, and the history its stored columns give it.
 */
export const invoiceDetailOf = (
  invoice: Invoice,
  positions: readonly InvoicePosition[] = positionsOf(invoice),
): InvoiceDetail => ({
  ...invoice,
  positions: positions.map((position) => ({
    ...position,
    voided_at: VOIDED_STATES.includes(invoice.state)
      ? `${invoice.invoice_date}T20:00:00+00:00`
      : null,
  })),
  history: historyOf(invoice),
});

/** `GET /billing/invoices/{id}` (I2): every listed invoice with its positions and its history. */
export const invoiceDetails: ReadonlyMap<string, InvoiceDetail> = new Map(
  invoiceList.map((invoice) => [invoice.id, invoiceDetailOf(invoice)]),
);

type ReconcileCandidate = components["schemas"]["ReconcileCandidateResponse"];

/**
 * What the stub's sevDesk holds for the recordings of I3 (docs/specs/admin-app.md, A3, Actions per state), by
 * invoice id. Every other draft still exists there, every other issued invoice has no cancellation, and every
 * other `pending` or `unknown` invoice has no draft there.
 */
export const stubSevdesk = {
  /**
   * Invoices sevDesk does not know: a refresh flags them `sevdesk_missing`, and `discard` records a draft among
   * them (one deleted in sevDesk); an issued one waits for the maintainer.
   */
  missing: [
    invoiceCases.draft.id,
    invoiceCases.sevdeskMissing.id,
  ] as readonly string[],
  /** Issued invoices sevDesk holds one whole cancellation (`SR`) of: `mark-cancelled` records it. */
  cancelled: [invoiceCases.needsCheck.id] as readonly string[],
  /**
   * Invoices whose draft sevDesk may still be saving: the API refuses to reconcile a `pending` one for three minutes
   * and an `unknown` one for 15 with `invoice_reconcile_too_early` (the site compares no clocks).
   */
  young: [invoiceCases.pending.id] as readonly string[],
  /** sevDesk's drafts a reconcile cannot decide between, by the invoice they may belong to: it stays as it is. */
  candidates: {
    [invoiceCases.unknown.id]: [
      {
        sevdesk_invoice_id: "90105",
        sevdesk_number: null,
        sevdesk_total_cents: 8000,
        sevdesk_created_at: "2026-12-08T16:58:00+00:00",
      },
      {
        sevdesk_invoice_id: "90106",
        sevdesk_number: null,
        sevdesk_total_cents: 7500,
        sevdesk_created_at: "2026-12-08T16:59:00+00:00",
      },
    ],
  } as Readonly<Record<string, readonly ReconcileCandidate[]>>,
};

/** The credit account the top-up case adds credit to: 10 hours bought at 40 € an hour, 3 of them used. */
const topupAccountId = invoiceCases.topup.prepaid_account_id!;

/** A lesson of Ben Schulz charged against the credit, with the balance after it. */
const creditLesson = (
  n: number,
  day: string,
  balance: number,
): StatementRow => ({
  kind: "lesson",
  id: `00000000-0000-4000-8000-${String(30000 + n).padStart(12, "0")}`,
  day,
  amount_cents: -4000,
  balance_cents: balance,
  created_at: `${day}T17:00:00+00:00`,
  voided_at: null,
  void_reason: null,
  note: null,
  invoice_id: null,
  invoice_number: null,
  invoice_display_state: null,
  unpaid_over_14_days: false,
  lesson_id: `00000000-0000-4000-8000-${String(31000 + n).padStart(12, "0")}`,
  student_id: benSchulz.id,
  student_name: benSchulz.display_name,
  subject: "Mathe",
  starts_at: `${day}T15:00:00+00:00`,
  minutes: 60,
  rate_cents_per_hour: 4000,
});

/** `GET /billing/prepaid-accounts/{id}/statement` of that account: one section, started by the top-up. */
export const topupStatement: PrepaidStatement = {
  account_id: topupAccountId,
  balance_cents: 28000,
  sections: [
    {
      carry_over_cents: 0,
      topup: {
        ...creditLesson(0, invoiceCases.topup.invoice_date, 40000),
        kind: "topup",
        amount_cents: 40000,
        invoice_id: invoiceCases.topup.id,
        invoice_number: invoiceCases.topup.sevdesk_number,
        invoice_display_state: invoiceCases.topup.display_state,
        lesson_id: null,
        student_id: null,
        student_name: null,
        subject: null,
        starts_at: null,
        minutes: null,
        rate_cents_per_hour: null,
      },
      rows: [
        creditLesson(1, "2026-11-27", 36000),
        creditLesson(2, "2026-12-01", 32000),
        creditLesson(3, "2026-12-04", 28000),
      ],
      children: [
        {
          student_id: benSchulz.id,
          student_name: benSchulz.display_name,
          lesson_count: 3,
          minutes: 180,
          amount_cents: 12000,
        },
      ],
      remainder_cents: 28000,
    },
  ],
};

/** `GET /billing/prepaid-accounts/{id}` of that account: its balance, 7 hours at 40 € an hour. */
export const topupAccount: PrepaidAccount = {
  ...prepaidAccounts.schulz,
  students: [...prepaidAccounts.schulz.students],
};
