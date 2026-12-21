import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";
import { formatBerlinMoment } from "@/lib/format";

/** The one field the footer reads of `GET /billing/sync-status`; it shows no `failure`, so it reads none of its codes. */
const SyncStatus = z.object({
  calendar_import: z.object({ succeeded_at: z.nullable(z.string()) }),
});

/** A slow API must not hold the footer, nor a page behind it, for the client's default 10 seconds. */
const TIMEOUT_MS = 3_000;

/**
 * The time of the last successful calendar import in Berlin, for the navigation footer: "15:04" today, with its
 * date otherwise ("14.12., 15:04"), so a days-old import never reads like today's. Undefined when no import has
 * succeeded yet, the read fails or the answer is off the contract: the footer is optional and
 * never breaks the shell.
 */
export async function lastCalendarSync(
  api: KnotumApiClient,
  now = new Date(),
): Promise<string | undefined> {
  try {
    const { data } = await api.GET("/api/v1/billing/sync-status", {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const parsed = SyncStatus.safeParse(data);
    const succeededAt = parsed.success
      ? parsed.data.calendar_import.succeeded_at
      : null;
    return succeededAt === null
      ? undefined
      : formatBerlinMoment(succeededAt, now);
  } catch {
    return undefined;
  }
}
