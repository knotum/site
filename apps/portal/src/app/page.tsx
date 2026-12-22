import { StatusPage } from "@knotum/ui/layout/status-page";
import { homePage } from "@/content/home";
import { LogoutButton } from "@/modules/auth";
import { requireSession } from "@/modules/auth/server";

import { BuildStatus } from "./_components/build-status";

/** The placeholder behind the login until the app shell exists; then `/` redirects by role (AD-12). */
export default async function Home() {
  await requireSession();
  return (
    <StatusPage
      eyebrow={homePage.eyebrow}
      title={homePage.title}
      lead={homePage.lead}
      actions={
        <>
          <BuildStatus />
          <LogoutButton label={homePage.actions.logout} />
        </>
      }
    />
  );
}
