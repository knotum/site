import "server-only";

import { Suspense } from "react";

import { notConfirmed } from "@/content/lessons";
import { RegionBoundary } from "@/components/layout/region-boundary";
import { HoldWritesOnAppear } from "@/lib/list-change";
import { apiFor, type Session } from "@/modules/auth/server";

import { NotConfirmedLessons } from "../components/not-confirmed-lessons";
import { readNotConfirmed } from "./not-confirmed";

async function NotConfirmedRead({ session }: { session: Session }) {
  const list = await readNotConfirmed(apiFor(session));
  // An empty region is not rendered (docs/specs/admin-app.md, A2, Regions).
  if (list.total === 0) return null;
  return (
    <>
      {/* The blocks below, some with a button that writes, move down now. */}
      <HoldWritesOnAppear />
      <NotConfirmedLessons {...list} />
    </>
  );
}

/**
 * The region "Noch nicht bestätigt" of A2, self-contained: it reads its rows itself, behind its own error
 * boundary and `Suspense`, so a failed read takes only this region down. A row's outcome shows above the boundary, in
 * the page's `ConfirmOutcomeProvider`: it stays when the row, or the whole list, leaves.
 */
export function NotConfirmedRegion({ session }: { session: Session }) {
  return (
    <RegionBoundary title={notConfirmed.title}>
      <Suspense fallback={null}>
        <NotConfirmedRead session={session} />
      </Suspense>
    </RegionBoundary>
  );
}
