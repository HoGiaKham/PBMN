/**
 * Utility functions for generating slugs from Vietnamese text
 */

/**
 * Normalize text tiếng Việt: loại bỏ dấu và chuyển về lowercase
 * VD: "Nguyễn Văn A" -> "nguyen van a", "Đỗ Thị B" -> "do thi b"
 */
export function normalizeVietnameseText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD") // Normalize unicode
    .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
    .replace(/đ/g, "d") // Replace đ
    .replace(/Đ/g, "d"); // Replace Đ
}

/**
 * Generate slug từ text (hỗ trợ tiếng Việt)
 * VD: "Dữ liệu mới" -> "du-lieu-moi", "Gọi lần 1" -> "goi-lan-1"
 */
export function generateSlug(text: string): string {
  return normalizeVietnameseText(text)
    .replace(/[^a-z0-9\s-]/g, "") // Remove special chars
    .trim()
    .replace(/\s+/g, "-") // Replace spaces with -
    .replace(/-+/g, "-") // Remove duplicate -
    .replace(/^-+|-+$/g, ""); // Remove leading/trailing dashes
}

/**
 * Generate unique code từ name bằng cách thêm số nếu trùng
 * VD: "Dữ liệu mới" -> "du-lieu-moi", nếu trùng -> "du-lieu-moi-2"
 */
export async function generateUniqueCode(
  name: string,
  checkExists: (code: string) => Promise<boolean>,
): Promise<string> {
  let baseSlug = generateSlug(name);
  let code = baseSlug;
  let counter = 1;

  while (await checkExists(code)) {
    counter++;
    code = `${baseSlug}-${counter}`;
  }

  return code;
}
