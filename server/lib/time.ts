/**
 * Returns today's date in Asia/Jakarta (WIB) formatted as YYYY-MM-DD.
 */
export function todayWIB(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

/**
 * Returns current UTC timestamp in ISO-8601 format.
 */
export function nowIso(): string {
  return new Date().toISOString()
}
