/**
 * Extract phone numbers from message text
 * Supports Vietnamese phone number formats
 */
export function extractPhoneNumbers(text: string): string[] {
  if (!text) return [];

  const phonePatterns = [
    /(\+84|84)[0-9]{9,10}/g, // +84xxxxxxxxx or 84xxxxxxxxx
    /0[0-9]{9,10}/g, // 0xxxxxxxxx
    /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // +84 xxx xxx xxx
    /0[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // 0xxx xxx xxx
  ];

  const phoneNumbers = new Set<string>();

  phonePatterns.forEach((pattern) => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach((phone) => {
        // Normalize phone number (remove spaces, ensure +84 format)
        const normalized = phone.replace(/\s/g, "");
        if (normalized.startsWith("84") && !normalized.startsWith("+84")) {
          phoneNumbers.add("+" + normalized);
        } else if (normalized.startsWith("0")) {
          phoneNumbers.add("+84" + normalized.substring(1));
        } else {
          phoneNumbers.add(normalized);
        }
      });
    }
  });

  return Array.from(phoneNumbers);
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
