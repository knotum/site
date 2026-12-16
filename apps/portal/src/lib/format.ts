const berlinTime = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
});

const berlinWeekday = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

const berlinDate = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "2-digit",
});

/** A `Date` of an API timestamp; undefined when it is not one. */
function parseTimestamp(timestamp: string): Date | undefined {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const berlinDayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
});

/** The Berlin day of an instant, "2026-12-08": only to compare two instants by it. */
export function berlinDay(instant: Date): string {
  return berlinDayKey.format(instant);
}

/** The clock time of an API timestamp in Berlin, "15:04"; undefined when it is not a timestamp. */
export function formatBerlinTime(timestamp: string): string | undefined {
  const date = parseTimestamp(timestamp);
  return date && berlinTime.format(date);
}

/** The day of an API timestamp in Berlin, "Mo., 07.12."; undefined when it is not a timestamp. */
export function formatBerlinDay(timestamp: string): string | undefined {
  const date = parseTimestamp(timestamp);
  return date && berlinWeekday.format(date);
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
 * An API timestamp in Berlin as read on the Berlin day `today` (`berlinDay`): the clock time alone on that day
 * ("15:04"), else with its date ("14.12., 15:04"); undefined when it is not a timestamp.
 */
export function formatBerlinMoment(
  timestamp: string,
  today: string,
): string | undefined {
  const date = parseTimestamp(timestamp);
  if (date === undefined) return undefined;
  const time = berlinTime.format(date);
  return berlinDay(date) === today
    ? time
    : `${berlinDate.format(date)}, ${time}`;
}

const berlinDay = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});

/** The day of an API timestamp in Berlin, "Mo., 07.12."; undefined when it is not a timestamp. */
export function formatBerlinDay(timestamp: string): string | undefined {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : berlinDay.format(date);
}
