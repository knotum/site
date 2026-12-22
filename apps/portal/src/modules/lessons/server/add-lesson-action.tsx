import "server-only";

import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

import { KnotumApiError } from "@knotum/api-client";
import { RegionBoundary } from "@/components/layout/region-boundary";
import { addLesson } from "@/content/lessons";
import { apiFor, type Session } from "@/modules/auth/server";

import { AddLessonDialog } from "../components/add-lesson-dialog";
import type { AddLessonOptions } from "../model/add-lesson";
import { readAddLessonOptions } from "./add-lesson";
import { logLessonWrite } from "./log";

/** What the dialog offers; undefined when the read failed, as a throw would take an open dialog off the page. */
async function readOptions(
  session: Session,
): Promise<AddLessonOptions | undefined> {
  try {
    return await readAddLessonOptions(apiFor(session));
  } catch (error) {
    unstable_rethrow(error);
    logLessonWrite(
      "lesson_options failed",
      error instanceof KnotumApiError
        ? { cause: error.reason, requestId: error.requestId }
        : // The name only: a message may carry data.
          { cause: error instanceof Error ? error.name : typeof error },
    );
    return undefined;
  }
}

async function AddLessonRead({ session }: { session: Session }) {
  return <AddLessonDialog options={await readOptions(session)} />;
}

/**
 * A2's header action "Termin eintragen" (docs/specs/admin-app.md, AD-16 and L3), self-contained: it reads the
 * students and subjects its dialog offers, behind its own error boundary and `Suspense`. A failed read takes only
 * the action down, and never a dialog that is already on the page: it goes on with what it last offered.
 */
export function AddLessonAction({ session }: { session: Session }) {
  return (
    <RegionBoundary title={addLesson.open}>
      <Suspense fallback={null}>
        <AddLessonRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}
