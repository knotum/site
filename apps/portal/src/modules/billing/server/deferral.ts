import "server-only";

import * as z from "zod/mini";

import type { KnotumApiClient } from "@knotum/api-client";
import { formatCalendarDay } from "@/lib/format";

import type { PayerBlock } from "../model/blocks";
import type {
  DeferralChoice,
  DeferralOffer,
  DeferralOption,
} from "../model/deferral";
import { ask } from "./invoice-check";

const berlinDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * The calendar day in Berlin at an instant of the server's clock, "2026-12-08": the "today" the API checks a
 * deferral's `until` against (`DeferralPutRequest`), never the browser's.
 */
export function berlinToday(now = Date.now()): string {
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    berlinDate.formatToParts(now).find((item) => item.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** A calendar day as midnight UTC: days are counted on it, so no time zone or clock change shifts one. */
const DAY_MS = 24 * 60 * 60 * 1000;
const asUtc = (day: string) => new Date(`${day}T00:00:00Z`);
const dayOf = (date: Date) => date.toISOString().slice(0, 10);
const addDays = (day: string, days: number) =>
  dayOf(new Date(asUtc(day).getTime() + days * DAY_MS));

/** The week's Sunday, as the mockup's "Bis Ende der Woche" (Tuesday 08.12. offers Sunday 13.12.). */
function endOfWeek(day: string): string {
  return addDays(day, (7 - asUtc(day).getUTCDay()) % 7);
}

/** The month's last day. */
function endOfMonth(day: string): string {
  const date = asUtc(day);
  return dayOf(
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)),
  );
}

/**
 * What "Zurückstellen" offers on `block` when today is `today` in Berlin (docs/specs/admin-app.md, L7, A-B20):
 * nothing on a block without a payer; "Nächster Termin" with the block's `until_next_lesson` exactly as the API
 * sent it, which the API never refuses on the day it was read, and only while it is not `null`; the week's and
 * the month's end only when that day is after today, as the API refuses any other (`deferral_not_after_today`).
 */
export function deferralOffer(
  block: PayerBlock,
  today: string,
): DeferralOffer | null {
  if (block.payerId === null) return null;
  const candidates: [DeferralChoice, string | null][] = [
    ["nextLesson", block.untilNextLesson],
    ["endOfWeek", after(today, endOfWeek(today))],
    ["endOfMonth", after(today, endOfMonth(today))],
  ];
  return {
    partyId: block.payerId,
    options: candidates.flatMap(([choice, until]): DeferralOption[] =>
      until === null
        ? []
        : [{ choice, until, day: formatCalendarDay(until) ?? until }],
    ),
    earliest: addDays(today, 1),
  };
}

/** `day` when it is after `today`, else null. ISO days compare as strings. */
const after = (today: string, day: string) => (day > today ? day : null);

/** How a deferral write ended, with what its log line needs. */
export type DeferralOutcome = Readonly<
  | { result: "confirmed" }
  | { result: "refused"; code: string; status: number }
  | { result: "uncertain"; status?: number; cause?: string; requestId?: string }
>;

/** The fields of the API's `DeferralResponse` a `PUT` is checked against. */
const Deferral = z.object({ party_id: z.string(), until: z.iso.date() });

/**
 * Sorts a write's answer: a 2xx the check accepts is confirmed; a 4xx with the API's code is refused, which
 * changes nothing; a server error, a body off the contract or no answer at all is uncertain, as the write may have
 * happened, so it is never retried and the page is read again (Rules of the arc).
 */
async function sortOut(
  call: () => Promise<{ data?: unknown; error?: unknown; response: Response }>,
  confirms: (data: unknown) => boolean,
): Promise<DeferralOutcome> {
  const answer = await ask(call);
  if (!answer.answered) {
    return {
      result: "uncertain",
      cause: answer.cause,
      requestId: answer.requestId,
    };
  }
  const { status, code, data } = answer;
  if (status >= 200 && status < 300) {
    return confirms(data)
      ? { result: "confirmed" }
      : { result: "uncertain", status, cause: "off_contract" };
  }
  if (status >= 500 || code === undefined)
    return { result: "uncertain", status };
  return { result: "refused", code, status };
}

const party = (partyId: string) => ({ path: { party_id: partyId } });

/** L7's two writes, one API operation each. */
export const deferralWrites = {
  /** "Zurückstellen": one `PUT` with the day as given; the API's answer must name that party and day. */
  defer: (api: KnotumApiClient, partyId: string, until: string) =>
    sortOut(
      () =>
        api.PUT("/api/v1/billing/parties/{party_id}/deferral", {
          params: party(partyId),
          body: { until },
        }),
      (data) => {
        const stored = Deferral.safeParse(data);
        return (
          stored.success &&
          stored.data.party_id === partyId &&
          stored.data.until === until
        );
      },
    ),
  /** "Jetzt abrechnen": one `DELETE`; the API answers 204 also for a party without a deferral. */
  release: (api: KnotumApiClient, partyId: string) =>
    sortOut(
      () =>
        api.DELETE("/api/v1/billing/parties/{party_id}/deferral", {
          params: party(partyId),
        }),
      () => true,
    ),
};
