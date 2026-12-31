import "server-only";

import { unstable_rethrow } from "next/navigation";
import * as z from "zod/mini";

import { KnotumApiError, type KnotumApiClient } from "@knotum/api-client";
import { ReadFailed, readAllPages } from "@/lib/read-pages";

import type { PartOption, SubjectsView } from "../model/subject";
import { logAdmin } from "./log";

const LinkedSubject = z.object({
  subject_id: z.int(),
  title: z.string(),
  part_id: z.nullable(z.string()),
});
const Part = z.object({ id: z.string(), name: z.string() });

/**
 * sevDesk's parts, or null when the read failed or took longer than the client's default: sevDesk being away or slow
 * hides no subject for long.
 */
async function readParts(api: KnotumApiClient): Promise<PartOption[] | null> {
  try {
    return await readAllPages(
      "GET /billing/sevdesk-parts",
      (offset) =>
        api.GET("/api/v1/billing/sevdesk-parts", {
          params: { query: { limit: 100, offset } },
        }),
      Part,
    );
  } catch (error) {
    // The login's redirect goes on.
    unstable_rethrow(error);
    // The code, the client's reason or the error's name only: a message may carry data.
    logAdmin("subject_parts_read failed", {
      cause:
        (error instanceof ReadFailed && error.code) ||
        (error instanceof KnotumApiError && error.reason) ||
        (error instanceof Error ? error.name : typeof error),
    });
    return null;
  }
}

/**
 * The screen's data: every CRM subject with its part (`GET /billing/subject-parts`), which must be readable, and the
 * parts to choose from (`GET /billing/sevdesk-parts`), which the API reads from sevDesk at that moment.
 */
export async function readSubjects(
  api: KnotumApiClient,
): Promise<SubjectsView> {
  const [subjects, parts] = await Promise.all([
    readAllPages(
      "GET /billing/subject-parts",
      (offset) =>
        api.GET("/api/v1/billing/subject-parts", {
          params: { query: { limit: 100, offset } },
        }),
      LinkedSubject,
    ),
    readParts(api),
  ]);
  const names = new Map(parts?.map(({ id, name }) => [id, name]));
  return {
    parts,
    rows: subjects.map(({ subject_id, title, part_id }) => ({
      id: subject_id,
      title,
      partId: part_id,
      partName: part_id === null ? null : (names.get(part_id) ?? null),
    })),
  };
}
