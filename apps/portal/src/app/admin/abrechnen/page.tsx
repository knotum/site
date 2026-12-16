import type { Metadata } from "next";

import { Heading } from "@knotum/ui/typography/heading";
import { billingPage } from "@/content/admin";
import { requireSession } from "@/modules/auth/server";

export const metadata: Metadata = billingPage.metadata;

/** A2 Abrechnen: the placeholder until its slices land. */
export default async function BillingPage() {
  await requireSession({ role: "admin" });
  return (
    <Heading as="h1" size="h4">
      {billingPage.title}
    </Heading>
  );
}
