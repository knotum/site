/**
 * Client-safe entry of the lessons module (docs/specs/admin-app.md, L2): the popover "Termin bearbeiten", which
 * the payer blocks' rows open as well, and what the page holds above its lists: B4's dialog (L6) and how the rows'
 * writes ended.
 */
export { ConfirmOutcomeProvider } from "./components/confirm-outcome";
export { EditLessonPopover } from "./components/edit-lesson-popover";
export { RecordCancellationProvider } from "./components/record-cancellation-dialog";
export { NOT_CONFIRMED_HEADING_ID } from "./model/not-confirmed";
export type { EditableLesson } from "./model/edit-lesson";
