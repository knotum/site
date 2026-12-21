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

const berlinShortDate = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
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

const berlinDate = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * The calendar day in Berlin at an instant, "2026-12-07". Built from the parts, not the formatted string: no
 * locale's order or separators to rely on.
 */
function berlinDayAt(instant: number | Date): string {
  const parts = berlinDate.formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/**
 * The day of an API timestamp in Berlin as a date input holds it, "2026-12-07"; undefined when it is not a
 * timestamp. The inverse of `berlinTimestamp`'s day.
 */
export function formatBerlinDate(timestamp: string): string | undefined {
  const date = parseTimestamp(timestamp);
  return date && berlinDayAt(date);
}

/**
 * The calendar day in Berlin at an instant of the server's clock, "2026-12-08": the "today" the API checks a
 * deferral's `until` against (`DeferralPutRequest`), never the browser's.
 */
export function berlinToday(now = Date.now()): string {
  return berlinDayAt(now);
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

/**
 * An API timestamp in Berlin as read at `now`: the clock time alone on the same Berlin day ("15:04"), else with
 * its date ("14.12., 15:04"); undefined when it is not a timestamp.
 */
export function formatBerlinMoment(
  timestamp: string,
  now: Date,
): string | undefined {
  const date = parseTimestamp(timestamp);
  if (date === undefined) return undefined;
  const time = berlinTime.format(date);
  return berlinDayAt(date) === berlinDayAt(now)
    ? time
    : `${berlinShortDate.format(date)}, ${time}`;
}

const euros = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

/** An amount the API sent in cents, as "30,00 €": display only, never a sum (docs/specs/admin-app.md, AD-03). */
export function formatCents(cents: number): string {
  return euros.format(cents / 100);
}

const hours = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

/**
 * Hours the API sent as an exact decimal string ("1.25", "-0.75"), as "1,25": display only, never a sum
 * (AD-03); undefined when it is not one.
 */
export function formatHours(decimal: string): string | undefined {
  if (!/^-?\d+(\.\d{1,2})?$/.test(decimal)) return undefined;
  return hours.format(Number(decimal));
}

const berlinOffset = new Intl.DateTimeFormat("en-US", {
  timeZone: "Europe/Berlin",
  timeZoneName: "longOffset",
});

/** Berlin's UTC offset at an instant, in minutes: "GMT+01:00" is 60. */
function berlinOffsetMinutes(instant: number): number {
  const name =
    berlinOffset
      .formatToParts(instant)
      .find((part) => part.type === "timeZoneName")?.value ?? "";
  const [, sign, hours, minutes] =
    /^GMT([+-])(\d{2}):(\d{2})$/.exec(name) ?? [];
  if (sign === undefined) return 0; // "GMT" alone is UTC
  return (sign === "-" ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A wall-clock time in Berlin as the API takes a start: `berlinTimestamp("2026-12-08", "15:30")` is
 * `"2026-12-08T15:30:00+01:00"`. Undefined for a malformed day or time, and for a wall time Berlin's clocks skip
 * in spring or pass twice in autumn: either would be a start nobody can tell apart, so none is guessed.
 */
export function berlinTimestamp(day: string, time: string): string | undefined {
  const date = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!date || !clock) return undefined;
  const [year, month, dayOfMonth] = date.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const [hour, minute] = clock.slice(1).map(Number) as [number, number];
  const wall = Date.UTC(year, month - 1, dayOfMonth, hour, minute);
  const check = new Date(wall);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== dayOfMonth ||
    hour > 23 ||
    minute > 59
  ) {
    return undefined;
  }
  // The offsets around that day; each one that maps the wall time to an instant Berlin reads back as it is a
  // reading of it. A normal time has exactly one, a skipped time none, a doubled time two.
  const offsets = new Set([
    berlinOffsetMinutes(wall - DAY_MS),
    berlinOffsetMinutes(wall + DAY_MS),
  ]);
  const readings = [...offsets].filter(
    (offset) => berlinOffsetMinutes(wall - offset * 60_000) === offset,
  );
  if (readings.length !== 1) return undefined;
  const offset = readings[0]!;
  const sign = offset < 0 ? "-" : "+";
  const pad = (value: number) => String(value).padStart(2, "0");
  const absolute = Math.abs(offset);
  return `${day}T${time}:00${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`;
}

/** A calendar day is no instant: it is formatted in UTC, so no time zone moves it to its neighbour. */
const calendarDay = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});
const calendarDayWithYear = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** A day the API sent as a date ("2026-12-11") at midnight UTC; undefined when it is not one. */
function parseCalendarDay(day: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const date = parseTimestamp(`${day}T00:00:00Z`);
  return date && date.toISOString().startsWith(day) ? date : undefined;
}

/**
 * A day the API sent as a date ("2026-12-11"), as "Fr., 11.12."; undefined when it is not one. Given `today`
 * ("2026-12-08"), a day in another year shows its year, "Mi., 12.01.2072", so two years never read alike.
 */
export function formatCalendarDay(
  day: string,
  today?: string,
): string | undefined {
  const date = parseCalendarDay(day);
  if (!date) return undefined;
  return today !== undefined && today.slice(0, 4) !== day.slice(0, 4)
    ? calendarDayWithYear.format(date)
    : calendarDay.format(date);
}

const calendarDate = new Intl.DateTimeFormat("de-DE", {
  timeZone: "UTC",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** A day the API sent as a date ("2026-12-07"), as "07.12.2026"; undefined when it is not one. */
export function formatCalendarDate(day: string): string | undefined {
  const date = parseCalendarDay(day);
  return date && calendarDate.format(date);
}
