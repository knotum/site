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
