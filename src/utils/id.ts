/**
 * Generates a lightweight unique identifier suitable for local records.
 * Replace with crypto.randomUUID() when a cryptographic ID source is needed.
 */
export function generateId(prefix = 'id'): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${timestamp}_${randomPart}`;
}
