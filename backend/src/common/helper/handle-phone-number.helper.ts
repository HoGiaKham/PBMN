import {
  EMPTY_PHONE_NUMBER_VARIANTS,
  PhoneNumberVariants,
} from "../../shared/types/phone-number-variants.type";

const PHONE_PATTERNS = [
  /(\+84|84)[0-9]{9,10}/g, // +84xxxxxxxxx or 84xxxxxxxxx
  /0[0-9]{9,10}/g, // 0xxxxxxxxx
  /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // +84 xxx xxx xxx
  /0[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // 0xxx xxx xxx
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

  if (international) {
    variants.international.push(international);
  }
  if (national) {
    variants.national.push(national);
  }
  if (raw) {
    variants.raw.push(raw.trim());
  }
}

function deduplicateVariants(
  variants: PhoneNumberVariants,
): PhoneNumberVariants {
  return {
    international: Array.from(new Set(variants.international)),
    national: Array.from(new Set(variants.national)),
    raw: Array.from(new Set(variants.raw)),
  };
}

export function buildPhoneVariantsFromList(
  numbers: string[],
  rawInputs?: string[],
): PhoneNumberVariants {
  const working: PhoneNumberVariants = {
    international: [],
    national: [],
    raw: [],
  };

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

  const working: PhoneNumberVariants = {
    international: [],
    national: [],
    raw: [],
  };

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
    normalized: deduped.international,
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
