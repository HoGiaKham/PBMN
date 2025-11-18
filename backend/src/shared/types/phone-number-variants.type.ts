export interface PhoneNumberVariants {
  international: string[];
  national: string[];
  raw: string[];
}

export const EMPTY_PHONE_NUMBER_VARIANTS: PhoneNumberVariants = {
  international: [],
  national: [],
  raw: [],
};

export function ensurePhoneNumberVariants(
  value?: PhoneNumberVariants | null,
): PhoneNumberVariants {
  if (!value) {
    return {
      international: [],
      national: [],
      raw: [],
    };
  }

  return {
    international: Array.isArray(value.international)
      ? Array.from(new Set(value.international))
      : [],
    national: Array.isArray(value.national)
      ? Array.from(new Set(value.national))
      : [],
    raw: Array.isArray(value.raw) ? Array.from(new Set(value.raw)) : [],
  };
}

export function mergePhoneNumberVariants(
  target: PhoneNumberVariants | undefined | null,
  source: PhoneNumberVariants | undefined | null,
): PhoneNumberVariants {
  const safeTarget = ensurePhoneNumberVariants(target);
  const safeSource = ensurePhoneNumberVariants(source);

  return {
    international: Array.from(
      new Set([...safeTarget.international, ...safeSource.international]),
    ),
    national: Array.from(
      new Set([...safeTarget.national, ...safeSource.national]),
    ),
    raw: Array.from(new Set([...safeTarget.raw, ...safeSource.raw])),
  };
}

