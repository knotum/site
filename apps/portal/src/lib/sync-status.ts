import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";

/** The one field the footer reads of `GET /billing/sync-status`; it shows no `failure`, so it reads none of its codes. */
const SyncStatus = z.object({
  calendar_import: z.object({
    succeeded_at: z.nullable(z.iso.datetime({ offset: true })),
  }),
});

/** A slow API must not hold the footer, nor a page behind it, for the client's default 10 seconds. */
const TIMEOUT_MS = 3_000;

/**
 * The instant of the last successful calendar import, for the navigation footer. Undefined when no import has
 * succeeded yet, the read fails or the answer is off the contract, a time without its offset included: the footer
 * is optional and never breaks the shell.
 */
export async function lastCalendarSync(
  api: KnotumApiClient,
): Promise<string | undefined> {
  try {
    const { data } = await api.GET("/api/v1/billing/sync-status", {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const parsed = SyncStatus.safeParse(data);
    return parsed.data?.calendar_import.succeeded_at ?? undefined;
  } catch {
    return undefined;
  }
}
