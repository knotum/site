import { notFound, redirect } from "next/navigation";

import { landingFor } from "@/lib/routes";
import { requireSession } from "@/modules/auth/server";

/** `/` sends the session to its area by role (AD-12): the admin to A2 until A1 exists. */
export default async function Home() {
  const { roles } = await requireSession();
  const landing = landingFor(roles);
  if (landing === undefined) notFound();
  redirect(landing);
}
