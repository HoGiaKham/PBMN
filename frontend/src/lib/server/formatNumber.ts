import { isNullOrEmpty } from "./isNullOrEmpty"
import { LOCALE } from "@/lib/constants"

export function formatNumber(value?: number | string | null) {
  if (isNullOrEmpty(value)) return "-"
  return new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 }).format(Number(value))
}

export function formatPercent(
  value?: number | string | null,
  opts?: { fromFraction?: boolean; digits?: number },
): string {
  if (isNullOrEmpty(value)) return "-"

  const n = typeof value === "string" ? parseFloat(value) : (value as number)
  if (!isFinite(n)) return "-"

  const { fromFraction = false, digits = 2 } = opts ?? {}
  const v = fromFraction ? n : n / 100

  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v)
}
