export default function buildQueryParams<T extends Record<string, any>>(
  params: T,
): URLSearchParams {
  const filteredEntries = Object.entries(params).filter(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ([_, value]) => value !== undefined && value !== null,
  )

  const stringifiedEntries = filteredEntries.map(([key, value]) => [key, String(value)])
  console.log(params, stringifiedEntries)

  return new URLSearchParams(stringifiedEntries as [string, string][])
}
