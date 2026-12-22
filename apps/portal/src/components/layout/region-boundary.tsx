"use client";

import { catchError, type ErrorInfo } from "next/error";

import { Button } from "@knotum/ui/primitives/button";
import { Card } from "@knotum/ui/primitives/card";
import { Text } from "@knotum/ui/typography/text";
import { regionError } from "@/content/admin";

/** What stands in a region's place when its read failed. */
export function RegionFailed({
  title,
  retry,
}: {
  title: string;
  retry: () => void;
}) {
  return (
    <Card
      surface="flat"
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
    >
      <Text size="small">{regionError.failed.replace("{title}", title)}</Text>
      <Button variant="outline" size="sm" onClick={retry}>
        {regionError.retry}
      </Button>
    </Card>
  );
}

function RegionError({ title }: { title: string }, { retry }: ErrorInfo) {
  return <RegionFailed title={title} retry={() => retry()} />;
}

/**
 * The error boundary of one region of an admin page (docs/specs/admin-app.md, A2, Regions): a read that fails
 * takes only its region down, which offers to load it again; the rest of the page stays.
 */
export const RegionBoundary = catchError(RegionError);
