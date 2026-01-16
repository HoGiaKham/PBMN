/**
 * Check if value is null, undefined, or empty string
 */
export function isNullOrEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === ""
}