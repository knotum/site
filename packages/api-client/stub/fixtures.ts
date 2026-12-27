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

export interface StubAccount {
  username: string;
  password: string;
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

export const stubAccounts: readonly StubAccount[] = [
  adminAccount,
  tutorAccount,
];

/** Token lifetimes the stub answers with, in seconds. */
export const stubLifetimes = {
  accessToken: 300,
  session: 8 * 60 * 60,
} as const;
