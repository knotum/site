const berlinTime = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
});

const berlinDay = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

/** A `Date` of an API timestamp; undefined when it is not one. */
function parseTimestamp(timestamp: string): Date | undefined {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** The clock time of an API timestamp in Berlin, "15:04"; undefined when it is not a timestamp. */
export function formatBerlinTime(timestamp: string): string | undefined {
  const date = parseTimestamp(timestamp);
  return date && berlinTime.format(date);
}

/** The day of an API timestamp in Berlin, "Mo., 07.12."; undefined when it is not a timestamp. */
export function formatBerlinDay(timestamp: string): string | undefined {
  const date = parseTimestamp(timestamp);
  return date && berlinDay.format(date);
}

/** Start and end of an API's lesson in Berlin, "16:00–17:30"; undefined when either is not a timestamp. */
export function formatBerlinTimeRange(
  start: string,
  end: string,
): string | undefined {
  const from = formatBerlinTime(start);
  const to = formatBerlinTime(end);
  return from && to && `${from}–${to}`;
}

const euros = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

/** An amount the API sent in cents, as "30,00 €": display only, never a sum (docs/specs/admin-app.md, AD-03). */
export function formatCents(cents: number): string {
  return euros.format(cents / 100);
}

/** A calendar day is no instant: it is formatted in UTC, so no time zone moves it to its neighbour. */
const calendarDay = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

/** A day the API sent as a date ("2026-12-11"), as "Fr., 11.12."; undefined when it is not one. */
export function formatCalendarDay(day: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const date = parseTimestamp(`${day}T00:00:00Z`);
  return date && date.toISOString().startsWith(day)
    ? calendarDay.format(date)
    : undefined;
}
