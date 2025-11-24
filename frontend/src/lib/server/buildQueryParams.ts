export default function buildQueryParams<T extends Record<string, any>>(
  params: T,
): URLSearchParams {
  const filteredEntries = Object.entries(params).filter(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ([_, value]) => value !== undefined && value !== null,
  )

  const stringifiedEntries = filteredEntries.map(([key, value]) => {
    if (Array.isArray(value)) {
      return [key, JSON.stringify(value)] // stringify mảng
    }
    if (value instanceof Date) {
      return [key, value.toISOString()] // Convert Date to ISO string
    }
    if (typeof value === "object") {
      return [key, JSON.stringify(value)] // stringify object
    }
    return [key, String(value)] // fallback
  })

  return new URLSearchParams(stringifiedEntries as [string, string][])
}
