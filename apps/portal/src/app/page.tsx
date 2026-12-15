import { StatusPage } from "@knotum/ui/layout/status-page";
import { homePage } from "@/content/home";

import { BuildStatus } from "./_components/build-status";

/** The placeholder until the login and the app shell exist; then `/` redirects by role (AD-12). */
export default function Home() {
  return (
    <StatusPage
      eyebrow={homePage.eyebrow}
      title={homePage.title}
      lead={homePage.lead}
      actions={<BuildStatus />}
    />
  );
}
