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

/** A Berlin day with its year, only to compare two instants by it. */
const berlinDayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Berlin",
});

/** The clock time of an API timestamp in Berlin, "15:04"; undefined when it is not a timestamp. */
export function formatBerlinTime(timestamp: string): string | undefined {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : berlinTime.format(date);
}

/**
 * An API timestamp in Berlin as read at `now`: the clock time alone on the same Berlin day ("15:04"), else with
 * its date ("14.12., 15:04"); undefined when it is not a timestamp.
 */
export function formatBerlinMoment(
  timestamp: string,
  now: Date,
): string | undefined {
  const time = formatBerlinTime(timestamp);
  if (time === undefined) return undefined;
  const date = new Date(timestamp);
  return berlinDayKey.format(date) === berlinDayKey.format(now)
    ? time
    : `${berlinDate.format(date)}, ${time}`;
}
