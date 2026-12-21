/**
 * One login's payer blocks and lessons (docs/specs/admin-app.md, L2, L4 to L6): the only block model of the stub.
 * `server.ts` gives each login its own copy of the fixtures; every write that charges, cancels or moves a lesson
 * changes these copies through the functions here, so the blocks, their rows, the summary and the invoice preview
 * always agree, and every other login still sees the fixtures. Synthetic data only.
 */
import type { components } from "../src/schema.ts";

type Lesson = components["schemas"]["LessonResponse"];
type PayerBlock = components["schemas"]["PayerBlockResponse"];

export interface LoginBooks {
  /** All lessons of the login, open or not. */
  lessons: Map<string, Lesson>;
  /** Its blocks; the lessons they name are its open ones. */
  blocks: PayerBlock[];
}

/** By start, the older first. */
export const byStart = (a: { starts_at: string }, b: { starts_at: string }) =>
  Date.parse(a.starts_at) - Date.parse(b.starts_at);

/** The login's open lessons, those its blocks name, by start. */
export function openLessons(books: LoginBooks): Lesson[] {
  const open = new Set(books.blocks.flatMap((block) => block.lesson_ids));
  return [...books.lessons.values()]
    .filter((lesson) => open.has(lesson.id))
    .sort(byStart);
}

/** Takes a lesson out of a block's blockers or warnings; one left without lessons goes. */
const without = <T extends { lesson_ids: string[] }>(
  items: T[],
  lessonId: string,
): T[] =>
  items
    .map((item) => ({
      ...item,
      lesson_ids: item.lesson_ids.filter((id) => id !== lessonId),
    }))
    .filter((item) => item.lesson_ids.length > 0);

/** Takes `lesson` out of the login's block that holds it; a block left empty goes. */
export function leaveBlock(books: LoginBooks, lesson: Lesson): void {
  const block = books.blocks.find((candidate) =>
    candidate.lesson_ids.includes(lesson.id),
  );
  if (!block) return;
  block.lesson_ids = block.lesson_ids.filter((id) => id !== lesson.id);
  block.lesson_count = block.lesson_ids.length;
  block.total_cents -= lesson.amount_cents;
  block.blockers = without(block.blockers, lesson.id);
  block.warnings = without(block.warnings, lesson.id);
  const stays = (studentId: string) =>
    block.lesson_ids.some(
      (id) => books.lessons.get(id)?.student_id === studentId,
    );
  block.students = block.students.filter((student) => stays(student.id));
  if (block.lesson_ids.length === 0) {
    books.blocks = books.blocks.filter((other) => other !== block);
  }
}

/** Puts `lesson` into its payer's block on its route, by start; a payer without one gets a ready block. */
export function joinBlock(books: LoginBooks, lesson: Lesson): void {
  let block = books.blocks.find(
    (candidate) =>
      candidate.payer_id === lesson.payer_id &&
      candidate.route === lesson.route,
  );
  if (!block) {
    block = {
      payer_id: lesson.payer_id,
      payer_name: lesson.payer_name,
      route: lesson.route,
      students: [],
      lesson_ids: [],
      lesson_count: 0,
      total_cents: 0,
      next_lesson_on: null,
      until_next_lesson: null,
      deferred_until: null,
      prepaid_account_id: null,
      state: "ready",
      blockers: [],
      warnings: [],
    };
    books.blocks.push(block);
  }
  const startOf = (id: string) =>
    Date.parse(books.lessons.get(id)?.starts_at ?? "");
  block.lesson_ids = [...block.lesson_ids, lesson.id].sort(
    (a, b) => startOf(a) - startOf(b),
  );
  block.lesson_count = block.lesson_ids.length;
  block.total_cents += lesson.amount_cents;
  if (!block.students.some((student) => student.id === lesson.student_id)) {
    block.students = [
      ...block.students,
      { id: lesson.student_id, name: lesson.student_name },
    ].sort((a, b) => a.name.localeCompare(b.name, "de"));
  }
}

/** Clears the `payer_changed` mark of a lesson whose payer was resolved anew. */
export function clearPayerChanged(books: LoginBooks, lessonId: string): void {
  for (const block of books.blocks) {
    block.warnings = block.warnings.flatMap((warning) =>
      warning.code === "payer_changed"
        ? without([warning], lessonId)
        : [warning],
    );
  }
}
