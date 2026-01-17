// lib/storage/encode.ts
export function encode(value: any): any {
  if (value instanceof Date) {
    return {
      __type: "Date",
      value: value.toISOString(),
    }
  }

  if (Array.isArray(value)) {
    return value.map(encode)
  }

  if (value && typeof value === "object") {
    const encoded: any = {}
    for (const key in value) {
      encoded[key] = encode(value[key])
    }
    return encoded
  }

  return value
}
