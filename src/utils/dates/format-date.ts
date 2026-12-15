const displayDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Formats a date deterministically across build environments (e.g. "11 Jun 2025").
 */
export function formatDisplayDate(input: Date | number | string): string {
  return displayDateFormatter.format(new Date(input));
}

/**
 * Formats a date as a valid zero-padded HTML `<time datetime>` value ("YYYY-MM-DD").
 */
export function formatIsoDate(input: Date | number | string): string {
  return new Date(input).toISOString().slice(0, 10);
}
