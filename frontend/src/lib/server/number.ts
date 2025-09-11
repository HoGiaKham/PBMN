function isNilOrEmpty(value: unknown): boolean {
  return value === null || value === undefined || value === ""
}

export function formatNumber(value?: number | string | null) {
  if (isNilOrEmpty(value)) return "-"
  return new Intl.NumberFormat("vi-VN", { maximumSignificantDigits: 3 }).format(Number(value))
}

export function formatCurrency(value?: number | string | null): string {
  if (isNilOrEmpty(value)) return "-"
  const number = Number(value)
  return number.toLocaleString("vi-VN")
}

export function formatMoney(value?: number | string | null): string {
  if (isNilOrEmpty(value)) return "-"
  const number = Number(value)
  return number.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
  })
}

export function formatPercent(
  value?: number | string | null,
  opts?: { fromFraction?: boolean; digits?: number },
): string {
  if (isNilOrEmpty(value)) return "-"

  const n = typeof value === "string" ? parseFloat(value) : (value as number)
  if (!isFinite(n)) return "-"

  const { fromFraction = false, digits = 2 } = opts ?? {}
  const v = fromFraction ? n : n / 100

  return new Intl.NumberFormat("vi-VN", {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v)
}
