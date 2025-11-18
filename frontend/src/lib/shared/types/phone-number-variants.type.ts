export type PhoneNumberVariants = {
  international: string[]
  national: string[]
  raw: string[]
}

export const EMPTY_PHONE_NUMBER_VARIANTS: PhoneNumberVariants = {
  international: [],
  national: [],
  raw: [],
}

export function ensurePhoneNumberVariants(
  value?: PhoneNumberVariants | null,
): PhoneNumberVariants {
  if (!value) return EMPTY_PHONE_NUMBER_VARIANTS
  return {
    international: Array.isArray(value.international)
      ? Array.from(new Set(value.international))
      : [],
    national: Array.isArray(value.national)
      ? Array.from(new Set(value.national))
      : [],
    raw: Array.isArray(value.raw) ? Array.from(new Set(value.raw)) : [],
  }
}

export function flattenPhoneNumberVariants(
  value?: PhoneNumberVariants | null,
): string[] {
  const variants = ensurePhoneNumberVariants(value)
  const ordered = [
    ...variants.raw,
    ...variants.international,
    ...variants.national,
  ]
  return Array.from(new Set(ordered)).filter(Boolean)
}

