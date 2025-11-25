/**
 * PhoneNumberVariants là một mảng các object, mỗi object chứa 3 field:
 * - international: số điện thoại quốc tế (ví dụ: "+8498888...")
 * - national: số điện thoại đã format (ví dụ: "098888...")
 * - raw: số điện thoại nguyên bản từ tin nhắn
 */
export type PhoneNumberVariants = Array<{
  international: string;
  national: string;
  raw: string;
}>;

export const EMPTY_PHONE_NUMBER_VARIANTS: PhoneNumberVariants = [];

/**
 * Đảm bảo value là PhoneNumberVariants hợp lệ
 */
export function ensurePhoneNumberVariants(
  value?: PhoneNumberVariants | null,
): PhoneNumberVariants {
  if (!value) {
    return [];
  }

  // Nếu đã là array format
  if (Array.isArray(value)) {
    return value.filter(
      (phone) =>
        phone &&
        typeof phone === "object" &&
        ("international" in phone || "national" in phone || "raw" in phone),
    ) as PhoneNumberVariants;
  }

  // Nếu không phải array, trả về mảng rỗng
  return [];
}

/**
 * Flatten PhoneNumberVariants thành mảng string
 * Ưu tiên: raw > international > national
 */
export function flattenPhoneNumberVariants(
  value?: PhoneNumberVariants | null,
): string[] {
  const variants = ensurePhoneNumberVariants(value);
  const ordered: string[] = [];

  variants.forEach((phone) => {
    if (phone.raw) ordered.push(phone.raw);
    if (phone.international) ordered.push(phone.international);
    if (phone.national) ordered.push(phone.national);
  });

  return Array.from(new Set(ordered)).filter(Boolean);
}

