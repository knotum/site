/** The portal's routes; the only place a path is written. */
export const routes = {
  home: "/",
  login: "/login",
  admin: {
    billing: "/admin/abrechnen",
    invoices: "/admin/rechnungen",
    subjects: "/admin/faecher",
  },
} as const;

/**
 * Where `/` sends a session (AD-12): the admin to A2 until A1 exists. A role the portal has no area for yet
 * gets none; goal 1 opens a session for the admin only (docs/specs/admin-app.md, Session, Login).
 */
export function landingFor(roles: readonly string[]): string | undefined {
  return roles.includes("admin") ? routes.admin.billing : undefined;
}
