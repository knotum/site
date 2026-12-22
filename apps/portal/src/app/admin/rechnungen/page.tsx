import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { invoicesPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";

export const metadata: Metadata = invoicesPage.metadata;

/** A3 Rechnungen: the placeholder until its slices land. */
export default async function InvoicesPage() {
  await requireSession({ role: "admin" });
  return (
    <Heading as="h1" size="h4">
      {invoicesPage.title}
    </Heading>
  );
}
