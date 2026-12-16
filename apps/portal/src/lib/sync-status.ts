import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";
import { formatBerlinTime } from "@/lib/format";

/** The one field the footer reads of `GET /billing/sync-status`; `failure` is not read (open question, issue 451 of knotum/api). */
const SyncStatus = z.object({
  calendar_import: z.object({ succeeded_at: z.nullable(z.string()) }),
});

/** A slow API must not hold the footer, nor a page behind it, for the client's default 10 seconds. */
const TIMEOUT_MS = 3_000;

/**
 * The time of the last successful calendar import, "15:04" in Berlin, for the navigation footer. Undefined when
 * no import has succeeded yet, the read fails or the answer is off the contract: the footer is optional and
 * never breaks the shell.
 */
export async function lastCalendarSync(
  api: KnotumApiClient,
): Promise<string | undefined> {
  try {
    const { data } = await api.GET("/api/v1/billing/sync-status", {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const parsed = SyncStatus.safeParse(data);
    const succeededAt = parsed.success
      ? parsed.data.calendar_import.succeeded_at
      : null;
    return succeededAt === null ? undefined : formatBerlinTime(succeededAt);
  } catch {
    return undefined;
  }
}
