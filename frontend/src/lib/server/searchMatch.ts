import { normalizeVietnameseText } from "./slugify" 

/**
 * Hàm kiểm tra một item có khớp với từ khóa tìm kiếm hay không
 * Shared search logic cho toàn dự án
 */
export const isSearchMatch = <T>(
  item: T,
  searchText: string,
  fieldGetters: ((item: T) => string | null | undefined)[]
): boolean => {
  if (!searchText?.trim()) return true

  const query = normalizeVietnameseText(searchText.trim())

  return fieldGetters.some((getter) => {
    const value = getter(item)
    if (!value) return false
    
    // Chuẩn hóa giá trị của field để so sánh
    const normalizedValue = normalizeVietnameseText(value)
    return normalizedValue.includes(query)
  })
}