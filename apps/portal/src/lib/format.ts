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

/**
 * A wall-clock time in Berlin as the API takes a start: `berlinTimestamp("2026-12-08", "15:30")` is
 * `"2026-12-08T15:30:00+01:00"`. Undefined for a malformed day or time and for a time Berlin skips when its clocks go
 * forward, which would be a start nobody entered.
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
  // The offset in force at that wall time: guess with the offset at the wall time read as UTC, then confirm.
  let offset = berlinOffsetMinutes(wall);
  offset = berlinOffsetMinutes(wall - offset * 60_000);
  if (berlinOffsetMinutes(wall - offset * 60_000) !== offset) return undefined;
  // A wall time in the spring gap maps to an instant whose Berlin clock reads otherwise.
  const instant = wall - offset * 60_000;
  if (formatBerlinTime(new Date(instant).toISOString()) !== time) {
    return undefined;
  }
  const sign = offset < 0 ? "-" : "+";
  const pad = (value: number) => String(value).padStart(2, "0");
  const absolute = Math.abs(offset);
  return `${day}T${time}:00${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`;
}
