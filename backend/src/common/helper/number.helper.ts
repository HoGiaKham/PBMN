/**
 * Helper functions for number operations
 */

/**
 * Parse giá trị sang number với default value
 * @param value - Giá trị cần parse (có thể là number, string, hoặc bất kỳ)
 * @param defaultValue - Giá trị mặc định nếu không parse được (mặc định là 0)
 * @returns number - Giá trị đã parse hoặc default value
 */
export function parseNumber(
  value: number | string | null | undefined,
  defaultValue: number = 0,
): number {
  if (typeof value === "number") {
    return value;
  }

  if (value === null || value === undefined) {
    return defaultValue;
  }

  const parsed = parseInt(String(value), 10);
  return isNaN(parsed) ? defaultValue : parsed;
}
