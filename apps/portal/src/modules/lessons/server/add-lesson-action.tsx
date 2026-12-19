import "server-only";

import { Suspense } from "react";

import { RegionBoundary } from "@/components/layout/region-boundary";
import { addLesson } from "@/content/lessons";
import { apiFor, type Session } from "@/modules/auth/server";

import { AddLessonDialog } from "../components/add-lesson-dialog";
import { readAddLessonOptions } from "./add-lesson";

async function AddLessonRead({ session }: { session: Session }) {
  const options = await readAddLessonOptions(apiFor(session));
  return <AddLessonDialog {...options} />;
}

/**
 * A2's header action "Termin eintragen" (docs/specs/admin-app.md, AD-16 and L3), self-contained: it reads the
 * students and subjects its dialog offers, behind its own error boundary and `Suspense`, so a failed read takes
 * only the action down.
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
