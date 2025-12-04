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
  /(\+84|84)[0-9]{9,10}/g, // +84xxxxxxxxx or 84xxxxxxxxx
  /0[0-9]{9,10}/g, // 0xxxxxxxxx
  /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // +84 xxx xxx xxx
  /0[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // 0xxx xxx xxx
  /\b[3-9][0-9]{8,9}\b/g, // xxxxxxxxx hoặc xxxxxxxxxx (9-10 số bắt đầu bằng 3-9, không có prefix)
  /[3-9][0-9]{2}\s[0-9]{3}\s[0-9]{3,4}/g, // xxx xxx xxx hoặc xxx xxx xxxx (có khoảng trắng, không có prefix)
];

type PhoneFormatPair = {
  international?: string;
  national?: string;
};

function sanitizePhoneCandidate(candidate: string): string {
  return candidate.replace(/[\s\-.]/g, "");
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

  return {
    international: `+${sanitized}`,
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

  PHONE_PATTERNS.forEach((pattern) => {
    const matches = text.match(pattern);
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
      international = sanitized.startsWith("+")
        ? sanitized
        : `+${sanitized}`;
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
