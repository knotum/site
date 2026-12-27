"use server";

import { refresh } from "next/cache";

import { requireSession } from "@/modules/auth/server";

/** Reads the page again after a write whose answer never reached the browser (`lib/submit-form.ts`). */
export async function rereadPage(): Promise<void> {
  await requireSession({ role: "admin" });
  refresh();
}
