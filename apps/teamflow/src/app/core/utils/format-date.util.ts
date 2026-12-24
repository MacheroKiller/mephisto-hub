const DAY = { month: 'short', day: 'numeric' } as const;

// Dates without time arrive as `YYYY-MM-DD`: read and written in UTC, or some
// time zones would show the day before.
const DAY_FORMAT = new Intl.DateTimeFormat('en', { ...DAY, timeZone: 'UTC' });
const DATE_FORMAT = new Intl.DateTimeFormat('en', { ...DAY, year: 'numeric' });
const MOMENT_FORMAT = new Intl.DateTimeFormat('en', {
  ...DAY,
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/** `2026-03-14` as `Mar 14`. */
export function formatDay(date: string): string {
  return DAY_FORMAT.format(new Date(date));
}

/** The day of a date with time, in the time zone of the user. */
export function formatDate(date: string): string {
  return DATE_FORMAT.format(new Date(date));
}

/** A date with time, in the time zone of the user. */
export function formatMoment(date: string): string {
  return MOMENT_FORMAT.format(new Date(date));
}
