import "server-only";

/** Server entry of the lessons module (docs/specs/admin-app.md, L1 to L3): what A2 composes. */
export { AddLessonAction } from "./server/add-lesson-action";
export { EditableLessonFields, toEditableLesson } from "./server/edit-lesson";
export { NotConfirmedRegion } from "./server/not-confirmed-region";
