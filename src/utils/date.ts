/**
 * Returns the current UTC timestamp in ISO-8601 format for consistent persistence.
 */
export function getIsoTimestamp(): string {
  return new Date().toISOString();
}
