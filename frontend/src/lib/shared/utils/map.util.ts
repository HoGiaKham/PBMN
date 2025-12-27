/**
 * Utility functions for mapping and default value handling
 */

/**
 * Map value với default fallback
 * Nếu value là null, undefined, hoặc empty string, trả về defaultValue
 * @param value - Giá trị cần map
 * @param defaultValue - Giá trị mặc định nếu value không hợp lệ
 * @returns Value hoặc defaultValue
 */
export function mapOrDefault<T>(value: T | null | undefined | "", defaultValue: T): T {
  if (value === null || value === undefined || value === "") {
    return defaultValue;
  }
  return value;
}

/**
 * Map array với validation
 * Nếu array không phải là array hợp lệ, trả về mảng rỗng
 * @param value - Giá trị cần kiểm tra
 * @param mapper - Function để map từng item
 * @returns Mảng đã map hoặc mảng rỗng
 */
export function mapArrayOrDefault<T, R>(
  value: T[] | null | undefined,
  mapper: (item: T, index: number) => R,
  defaultValue: R[] = [],
): R[] {
  if (!value || !Array.isArray(value) || value.length === 0) {
    return defaultValue;
  }
  return value.map(mapper);
}

