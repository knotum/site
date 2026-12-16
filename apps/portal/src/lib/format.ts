const berlinTime = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin",
  hour: "2-digit",
  minute: "2-digit",
});

/** The clock time of an API timestamp in Berlin, "15:04"; undefined when it is not a timestamp. */
export function formatBerlinTime(timestamp: string): string | undefined {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? undefined : berlinTime.format(date);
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
