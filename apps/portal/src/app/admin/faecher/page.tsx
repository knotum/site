import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { subjectsPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";
import { SubjectsRegion } from "@/modules/subjects/server";

export const metadata: Metadata = subjectsPage.metadata;

/** Fächer (docs/specs/admin-app.md, L12): the CRM's subjects and the sevDesk part each is billed as. */
export default async function SubjectsPage() {
  const session = await requireSession({ role: "admin" });
  return (
    <>
      <Heading as="h1" size="h4">
        {subjectsPage.title}
      </Heading>
      <SubjectsRegion session={session} />
    </>
  );
}
