// lib/storage/decode.ts
export function decode(value: any): any {
  if (
    value &&
    typeof value === "object" &&
    value.__type === "Date" &&
    typeof value.value === "string"
  ) {
    const date = new Date(value.value)
    return isNaN(date.getTime()) ? undefined : date
  }

  if (Array.isArray(value)) {
    return value.map(decode)
  }

  if (value && typeof value === "object") {
    const decoded: any = {}
    for (const key in value) {
      decoded[key] = decode(value[key])
    }
    return decoded
  }

  return value
}
