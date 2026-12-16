"use client";

import { catchError, type ErrorInfo } from "next/error";

import { Button } from "@knotum/ui/primitives/button";
import { Text } from "@knotum/ui/typography/text";

/**
 * The error boundary of one A2 region (docs/specs/admin-app.md, A2 Abrechnen, Regions): a region whose read
 * failed says so and offers "Erneut laden"; the other regions stay.
 */
function RegionError(
  { message, retryLabel }: { message: string; retryLabel: string },
  { retry }: ErrorInfo,
) {
  return (
    <section
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4"
    >
      <Text as="p" size="small">
        {message}
      </Text>
      <Button type="button" variant="outline" size="sm" onClick={() => retry()}>
        {retryLabel}
      </Button>
    </section>
  );
}

export const RegionBoundary = catchError(RegionError);
