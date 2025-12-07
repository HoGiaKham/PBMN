/**
 * Validate Vietnamese phone number
 * Hỗ trợ các format:
 * - 0xxxxxxxxx (10 số: 0 + số bắt đầu 3-9 + 8 số)
 * - +84xxxxxxxxx hoặc 84xxxxxxxxx (9 số sau prefix, bắt đầu 3-9)
 * - xxxxxxxxx (9 số bắt đầu bằng 3-9)
 * @param phone - Số điện thoại cần validate
 * @returns true nếu số điện thoại hợp lệ, false nếu không
 */
export function isValidVietnamesePhone(phone: string | null | undefined): boolean {
  if (!phone) return false;

  // Loại bỏ khoảng trắng, dấu gạch ngang, dấu chấm
  const sanitized = phone.replace(/[\s\-.]/g, "");

  if (!sanitized) return false;

  // Kiểm tra các pattern hợp lệ cho số điện thoại Việt Nam
  const patterns = [
    /^0[3-9][0-9]{8}$/, // 0xxxxxxxxx (10 số: 0 + số bắt đầu 3-9 + 8 số)
    /^(\+84|84)[3-9][0-9]{8}$/, // +84xxxxxxxxx hoặc 84xxxxxxxxx (9 số sau prefix, bắt đầu 3-9)
    /^[3-9][0-9]{8}$/, // xxxxxxxxx (9 số bắt đầu bằng 3-9)
  ];

  return patterns.some((pattern) => pattern.test(sanitized));
}

/**
 * Get error message for invalid phone number
 * @param phone - Số điện thoại cần validate
 * @returns Error message nếu không hợp lệ, null nếu hợp lệ
 */
export function getPhoneValidationError(
  phone: string | null | undefined,
): string | null {
  if (!phone || !phone.trim()) {
    return "Vui lòng nhập số điện thoại";
  }

  if (!isValidVietnamesePhone(phone)) {
    return "Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam (ví dụ: 0988888888, +84988888888)";
  }

  return null;
}

