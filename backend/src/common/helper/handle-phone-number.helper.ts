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
 * Merge hai PhoneNumberVariants, loại bỏ duplicate
 */
export function mergePhoneNumberVariants(
  target: PhoneNumberVariants | undefined | null,
  source: PhoneNumberVariants | undefined | null,
): PhoneNumberVariants {
  const safeTarget = ensurePhoneNumberVariants(target);
  const safeSource = ensurePhoneNumberVariants(source);

  // Merge và deduplicate dựa trên cả 3 fields
  const merged: PhoneNumberVariants = [...safeTarget];

  safeSource.forEach((sourcePhone) => {
    const exists = merged.some(
      (targetPhone) =>
        targetPhone.international === sourcePhone.international &&
        targetPhone.national === sourcePhone.national &&
        targetPhone.raw === sourcePhone.raw,
    );

    if (!exists) {
      merged.push(sourcePhone);
    }
  });

  return merged;
}

const PHONE_PATTERNS = [
  // Patterns without spaces (exact match)
  /(\+84|84)[0-9]{9,10}/g, // +84xxxxxxxxx or 84xxxxxxxxx
  /0[0-9]{9,10}/g, // 0xxxxxxxxx
  /\b[3-9][0-9]{8,9}\b/g, // xxxxxxxxx hoặc xxxxxxxxxx (9-10 số bắt đầu bằng 3-9, không có prefix)

  // Specific patterns with common spacing formats (more efficient for common cases)
  // International format with spaces
  /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // +84 xxx xxx xxx
  /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{4}/g, // +84 xxx xxx xxxx

  // National format with common spacing patterns
  /0[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // 0xxx xxx xxx
  /0[0-9]{2}\s[0-9]{3}\s[0-9]{4}/g, // 0xx xxx xxxx (e.g., "083 687 1535")
  /0[0-9]{2}\s[0-9]{6}/g, // 0xx xxxxxx (e.g., "038 851630")
  /0[0-9]{3}\s[0-9]{3}\s[0-9]{4}/g, // 0xxx xxx xxxx
  /0\d{3,4}\s\d{6}/g, // 0xxx xxxxxx or 0xxxx xxxxxx (e.g., "0989 215799")
  // NEW pattern for mixed separators (0xx xxx xxx format) - with negative lookahead to avoid matching partial 10-digit numbers
  /0[0-9]{2}\s[0-9]{3}\s[0-9]{3}(?![0-9])/g, // 0xx xxx xxx (e.g., "038 851 630", not followed by digit to avoid matching "083 687 153" in "083 687 1535")

  // Patterns with flexible spaces - match digits with spaces anywhere (but not newlines)
  // These patterns handle irregular spacing and user input errors
  // International format: +84 or 84 followed by 9-10 digits with optional spaces/tabs
  // Use [ \t]+ instead of \s+ to avoid matching across newlines
  // Negative lookahead: not followed by space/tab+digit or digit (to prevent over-matching)
  /(\+84|84)(?:[ \t]*\d){9,10}(?![ \t]*\d)(?!\d)/g, // +84 xxx xxx xxx or +84 x x x x x x x x x (flexible spacing)

  // National format starting with 0: 0 followed by 9-10 digits with optional spaces/tabs anywhere
  // This pattern matches: 0 + (9-10 digits with spaces/tabs in between)
  // Examples: "0 9 8 7 6 5 4 3 2 1", "09 12 34 56 78", "0987 654 321", "083 687 1535"
  // Use [ \t]+ instead of \s+ to avoid matching across newlines
  // Negative lookahead: not followed by space/tab+digit or digit (to prevent over-matching)
  /0(?:[ \t]*\d){9,10}(?![ \t]*\d)(?!\d)/g, // 0 followed by 9-10 digits with flexible spacing, not followed by more digits

  // Patterns with dots, dashes, or underscores (before normalization)
  /0[0-9]{1,2}[-._][0-9]{3}[-._][0-9]{3}[-._][0-9]{3,4}/g, // 0.987.654.321 or 0-987-654-321 or 0_987_654_321
  /0[-._][0-9]{3}[-._][0-9]{3}[-._][0-9]{3,4}/g, // 0.987.654.321 (starting with 0.)

  // Numbers without prefix, with specific spacing
  /[3-9][0-9]{2}\s[0-9]{3}\s[0-9]{3,4}/g, // xxx xxx xxx hoặc xxx xxx xxxx (có khoảng trắng, không có prefix)

  // Numbers without prefix, with flexible spaces (but not newlines)
  /\b[3-9](?:[ \t]*\d){8,9}(?![ \t]*\d)(?!\d)\b/g, // xxx xxx xxx hoặc xxx xxx xxxx (có khoảng trắng linh hoạt, không có prefix)
];

type PhoneFormatPair = {
  international?: string;
  national?: string;
};

function sanitizePhoneCandidate(candidate: string): string {
  // Replace letter O (uppercase) that comes before digits with 0 (people often type O instead of 0)
  // This handles cases like "O339611394" -> "0339611394"
  const withZero = candidate.replace(/(^|\s|\.|-|_|\*)O(\d)/g, "$10$2");
  // Remove leading dot and spaces, then remove all spaces, dots, dashes, asterisks, and underscores
  return withZero.replace(/^\.\s*/, "").replace(/[\s\-.*_]/g, "");
}

function derivePhoneFormats(candidate: string): PhoneFormatPair {
  if (!candidate) {
    return {};
  }

  const sanitized = sanitizePhoneCandidate(candidate);
  if (!sanitized) {
    return {};
  }

  const digitsOnly = sanitized.startsWith("+")
    ? sanitized.substring(1)
    : sanitized;

  if (!/^\d+$/.test(digitsOnly)) {
    return {};
  }

  if (sanitized.startsWith("+84")) {
    return {
      international: sanitized,
      national: `0${sanitized.substring(3)}`,
    };
  }

  if (sanitized.startsWith("84")) {
    return {
      international: `+${sanitized}`,
      national: `0${sanitized.substring(2)}`,
    };
  }

  if (sanitized.startsWith("0")) {
    return {
      international: `+84${sanitized.substring(1)}`,
      national: sanitized,
    };
  }

  if (sanitized.startsWith("+")) {
    return {
      international: sanitized,
      national:
        sanitized.length > 3 && sanitized.substring(1, 3) === "84"
          ? `0${sanitized.substring(3)}`
          : undefined,
    };
  }

  // For numbers without prefix (9-10 digits starting with 3-9)
  // Only assume Vietnamese format if it matches Vietnamese phone number patterns
  // Vietnamese mobile numbers start with 3, 5, 7, 8, 9 and have 9-10 digits
  if (/^[3-9]\d{8,9}$/.test(sanitized)) {
    const firstDigit = sanitized[0];
    const isValidVNFormat =
      ["3", "5", "7", "8", "9"].includes(firstDigit) &&
      (sanitized.length === 9 || sanitized.length === 10);

    if (isValidVNFormat) {
      return {
        international: `+84${sanitized}`,
        national: `0${sanitized}`,
      };
    }
  }

  return {
    international: sanitized.startsWith("+") ? sanitized : undefined,
    national: sanitized,
  };
}

function addPhoneToVariants(
  variants: PhoneNumberVariants,
  phone: string,
  rawValue?: string,
) {
  if (!phone) return;
  const { international, national } = derivePhoneFormats(phone);
  const raw = rawValue ?? phone;

  if (international || national || raw) {
    // Kiểm tra xem đã có chưa để tránh duplicate
    const exists = variants.some(
      (v) =>
        v.international === international &&
        v.national === national &&
        v.raw === raw.trim(),
    );

    if (!exists) {
      variants.push({
        international: international || "",
        national: national || "",
        raw: raw.trim(),
      });
    }
  }
}

function deduplicateVariants(
  variants: PhoneNumberVariants,
): PhoneNumberVariants {
  const seen = new Set<string>();
  const result: PhoneNumberVariants = [];

  variants.forEach((phone) => {
    const key = `${phone.international}|${phone.national}|${phone.raw}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(phone);
    }
  });

  return result;
}

export function buildPhoneVariantsFromList(
  numbers: string[],
  rawInputs?: string[],
): PhoneNumberVariants {
  const working: PhoneNumberVariants = [];

  numbers.forEach((phone, index) => {
    const rawValue = rawInputs?.[index] ?? phone;
    addPhoneToVariants(working, phone, rawValue);
  });

  return deduplicateVariants(working);
}

export function extractPhoneNumbersWithVariants(text: string): {
  variants: PhoneNumberVariants;
  normalized: string[];
} {
  if (!text) {
    return {
      variants: EMPTY_PHONE_NUMBER_VARIANTS,
      normalized: [],
    };
  }

  const working: PhoneNumberVariants = [];

  // Normalize text: replace dot, asterisk, dash, and underscore before numbers with space to help patterns match
  // e.g., "dt .0989 215799" -> "dt  0989 215799" (patterns can now match "0989 215799")
  // e.g., "038*851630" -> "038 851630" (patterns can now match "038 851630")
  // e.g., "038-851.630" -> "038 851 630" (patterns can now match "038 851 630")
  // e.g., "038_851 630" -> "038 851 630" (patterns can now match "038 851 630")
  // Important: replace ".0" or ". 0" with " 0" to preserve the leading zero
  // Also replace letter O/o (uppercase/lowercase) that comes before or between digits with 0 (people often type O/o instead of 0)
  // e.g., "O339611394" -> "0339611394", "O987 654 321" -> "0987 654 321", "dt .O989 215799" -> "dt  0989 215799"
  // e.g., "O83344o838" -> "0833440838" (both O and o are replaced)
  // Note: We keep original text for raw format, but normalize separators and letter O/o for better pattern matching
  // Patterns with \s+ will handle multiple spaces flexibly
  // Use word boundary (\b) to avoid matching O in words like "OK", "ON", but allow O at start of line or after whitespace/punctuation
  const normalizedText = text
    .replace(/(^|\s|\.|-|_|\*)[Oo](\d)/g, "$10$2") // Replace O/o before digits when preceded by start, whitespace, or separators
    .replace(/(\d)[Oo](\d)/g, "$10$2") // Replace O/o between digits (e.g., "O83344o838" -> "0833440838")
    .replace(/\.\s*0/g, " 0")
    .replace(/\.\s*(\d)/g, " $1")
    .replace(/\*\s*(\d)/g, " $1")
    .replace(/[-_]\s*(\d)/g, " $1");

  PHONE_PATTERNS.forEach((pattern) => {
    const matches = normalizedText.match(pattern);
    if (matches) {
      matches.forEach((rawPhone) => {
        addPhoneToVariants(working, rawPhone, rawPhone);
      });
    }
  });

  const deduped = deduplicateVariants(working);
  return {
    variants: deduped,
    normalized: deduped.map((v) => v.international).filter(Boolean),
  };
}

/**
 * Extract phone numbers from message text
 * Supports Vietnamese phone number formats
 */
export function extractPhoneNumbers(text: string): string[] {
  return extractPhoneNumbersWithVariants(text).normalized;
}

export function buildPhoneSearchVariants(rawSearch: string): string[] {
  if (!rawSearch) {
    return [];
  }

  let sanitized = rawSearch.replace(/[\s\-.]/g, "");

  if (!sanitized) {
    return [];
  }

  sanitized = sanitized
    .split("")
    .filter((char, index) => (index === 0 && char === "+") || /\d/.test(char))
    .join("");

  if (!sanitized) {
    return [];
  }

  const variants = new Set<string>();

  if (sanitized.startsWith("+84")) {
    variants.add(sanitized);
    variants.add(`0${sanitized.substring(3)}`);
  } else if (sanitized.startsWith("84")) {
    const withPlus = `+${sanitized}`;
    variants.add(withPlus);
    variants.add(`0${sanitized.substring(2)}`);
  } else if (sanitized.startsWith("0")) {
    variants.add(`+84${sanitized.substring(1)}`);
    variants.add(sanitized);
  }

  return Array.from(variants);
}

/**
 * Format phone number string to phone object with international and formatted number
 * @param phoneString - Phone number string (can be in various formats: +84..., 84..., 0...)
 * @returns Phone object with internationalNumber and formattedNumber
 * @deprecated Use formatPhoneToNewObject instead
 */
export function formatPhoneToObject(phoneString: string): {
  internationalNumber: string;
  formattedNumber: string;
} {
  if (!phoneString) {
    return {
      internationalNumber: "",
      formattedNumber: "",
    };
  }

  // Remove all spaces, dots, dashes
  const sanitized = phoneString.replace(/[\s\-.]/g, "");

  let internationalNumber: string;
  let formattedNumber: string;

  if (sanitized.startsWith("+84")) {
    // Already in international format: +84xxxxxxxxx
    internationalNumber = sanitized;
    formattedNumber = `0${sanitized.substring(3)}`;
  } else if (sanitized.startsWith("84") && sanitized.length >= 11) {
    // 84xxxxxxxxx format
    internationalNumber = `+${sanitized}`;
    formattedNumber = `0${sanitized.substring(2)}`;
  } else if (sanitized.startsWith("0")) {
    // 0xxxxxxxxx format
    formattedNumber = sanitized;
    internationalNumber = `+84${sanitized.substring(1)}`;
  } else {
    // Assume it's already formatted, try to convert
    formattedNumber = sanitized;
    if (sanitized.startsWith("0")) {
      internationalNumber = `+84${sanitized.substring(1)}`;
    } else {
      internationalNumber = sanitized.startsWith("+")
        ? sanitized
        : `+${sanitized}`;
    }
  }

  return {
    internationalNumber,
    formattedNumber,
  };
}

/**
 * Format phone number string to phone object with international and national format
 * @param phoneString - Phone number string (can be in various formats: +84..., 84..., 0...)
 * @returns Phone object with international and national
 */
export function formatPhoneToNewObject(phoneString: string): {
  international: string;
  national: string;
} {
  if (!phoneString) {
    return {
      international: "",
      national: "",
    };
  }

  // Remove all spaces, dots, dashes
  const sanitized = phoneString.replace(/[\s\-.]/g, "");

  let international: string;
  let national: string;

  if (sanitized.startsWith("+84")) {
    // Already in international format: +84xxxxxxxxx
    international = sanitized;
    national = `0${sanitized.substring(3)}`;
  } else if (sanitized.startsWith("84") && sanitized.length >= 11) {
    // 84xxxxxxxxx format
    international = `+${sanitized}`;
    national = `0${sanitized.substring(2)}`;
  } else if (sanitized.startsWith("0")) {
    // 0xxxxxxxxx format
    national = sanitized;
    international = `+84${sanitized.substring(1)}`;
  } else {
    // Assume it's already formatted, try to convert
    national = sanitized;
    if (sanitized.startsWith("0")) {
      international = `+84${sanitized.substring(1)}`;
    } else {
      international = sanitized.startsWith("+") ? sanitized : `+${sanitized}`;
    }
  }

  return {
    international,
    national,
  };
}

/**
 * Lấy số điện thoại cuối cùng từ PhoneNumberVariants
 * Ưu tiên: national > international > raw
 * @param variants - Mảng PhoneNumberVariants
 * @returns Số điện thoại cuối cùng hoặc chuỗi rỗng nếu không có
 */
export function getLastPhoneFromVariants(
  variants: PhoneNumberVariants,
): string {
  if (!variants || variants.length === 0) {
    return "";
  }

  const lastPhone = variants[variants.length - 1];
  return lastPhone.national || lastPhone.international || lastPhone.raw || "";
}
