/**
 * Normalize Vietnamese text: remove accents and convert to lowercase
 * Example: "Nguyễn Văn A" -> "nguyen van a", "Đỗ Thị B" -> "do thi b"
 */
export function normalizeVietnameseText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD") // Normalize unicode
    .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
    .replace(/đ/g, "d") // Replace đ
    .replace(/Đ/g, "d") // Replace Đ
}

/**
 * Generate slug from text (supports Vietnamese)
 * Example: "Dữ liệu mới" -> "du-lieu-moi", "Gọi lần 1" -> "goi-lan-1"
 */
export function slugify(text: string): string {
  if (!text) return ""
  
  return normalizeVietnameseText(text)
    .replace(/[^a-z0-9\s-]/g, "") // Remove special chars
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/-+/g, "-") // Remove duplicate -
    .replace(/^-+|-+$/g, "") // Remove leading/trailing dashes
}

