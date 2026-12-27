import "server-only";

/**
 * Server entry of the auth module (docs/specs/admin-app.md, Session): the session check every page, route
 * handler and action makes, the session's API client, and what `proxy.ts` and `/login` need.
 */
export {
  apiFor,
  loginAvailable,
  looksLikeSessionId,
  requireSession,
  sessionCookieName,
  type Session,
} from "./server/session";
export { login, logout } from "./server/actions";
