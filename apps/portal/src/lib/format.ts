const berlinTime = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
});

const berlinDate = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  day: "2-digit",
  month: "2-digit",
});

const berlinDayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
});

/** The Berlin day of an instant, "2026-12-08": only to compare two instants by it. */
export function berlinDay(instant: Date): string {
  return berlinDayKey.format(instant);
}

/** The clock time of an API timestamp in Berlin, "15:04"; undefined when it is not a timestamp. */
export function formatBerlinTime(timestamp: string): string | undefined {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : berlinTime.format(date);
}

/**
 * An API timestamp in Berlin as read on the Berlin day `today` (`berlinDay`): the clock time alone on that day
 * ("15:04"), else with its date ("14.12., 15:04"); undefined when it is not a timestamp.
 */
export function formatBerlinMoment(
  timestamp: string,
  today: string,
): string | undefined {
  const time = formatBerlinTime(timestamp);
  if (time === undefined) return undefined;
  const date = new Date(timestamp);
  return berlinDay(date) === today
    ? time
    : `${berlinDate.format(date)}, ${time}`;
}
