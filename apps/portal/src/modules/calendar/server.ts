import "server-only";

/**
 * Server entry of the calendar module (docs/specs/admin-app.md, L10): A2's region of calendar occurrences that
 * wait for an assignment or whose lesson's appointment changed, with assign and dismiss as server actions.
 */
export { CalendarEventsRegion } from "./server/region";
