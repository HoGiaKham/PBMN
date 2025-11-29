/**
 * Helper functions for array operations
 */

/**
 * Kiểm tra array có tồn tại và có ít nhất một phần tử
 * @param array - Array cần kiểm tra
 * @returns true nếu array tồn tại và có phần tử, false nếu không
 */
export function hasItems<T>(array: T[] | null | undefined): array is T[] {
	return Array.isArray(array) && array.length > 0;
}

