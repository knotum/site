import "server-only";

import { Suspense } from "react";

import { RegionBoundary } from "@/components/layout/region-boundary";
import { subjects as copy } from "@/content/subjects";
import { apiFor, type Session } from "@/modules/auth/server";

import { SubjectList } from "../components/subject-list";
import { readSubjects } from "./subjects";

async function SubjectsRead({ session }: { session: Session }) {
  return <SubjectList {...await readSubjects(apiFor(session))} />;
}

/** The subject screen's list (docs/specs/admin-app.md, L12) behind its own error boundary and `Suspense`. */
export function SubjectsRegion({ session }: { session: Session }) {
  return (
    <RegionBoundary title={copy.title}>
      <Suspense fallback={null}>
        <SubjectsRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}
