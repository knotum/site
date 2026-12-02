"use client";

import { StatusPage } from "@knotum/ui/layout/status-page";
import { Button } from "@knotum/ui/primitives/button";
import { errorPage } from "@/content/status";

/**
 * A page that could not be built: in the admin area most likely because the knotum API did not answer
 * (`KnotumApiUnavailableError`). The session is kept, so trying again is all it takes once the knotum API is back.
 */
export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <StatusPage
      eyebrow={errorPage.eyebrow}
      title={errorPage.title}
      lead={errorPage.lead}
      actions={
        <Button variant="primary" size="lg" onClick={() => retry()}>
          {errorPage.actions.retry}
        </Button>
      }
    />
  );
}
