"use client";

import { useEffect } from "react";

import { ErrorState } from "./_components/error-state";

/** Route-level error boundary: an uncaught render error degrades to a calm page with a retry. */
export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="flex-1">
      <ErrorState onRetry={retry} />
    </main>
  );
}
