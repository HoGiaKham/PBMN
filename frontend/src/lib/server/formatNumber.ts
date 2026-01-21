import { isNullOrEmpty } from "./isNullOrEmpty"
import { LOCALE } from "@/lib/constants"

export function formatNumber(value?: number | string | null) {
  if (isNullOrEmpty(value)) return "-"
  return new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 }).format(Number(value))
}

/**
 * Format số đơn giản: chỉ thêm dấu chấm phân cách hàng nghìn, không làm tròn
 */
export function formatNumberSimple(value?: number | string | null) {
  if (isNullOrEmpty(value)) return "-"
  const num = Number(value)
  if (!isFinite(num)) return "-"
  
  // Chỉ thêm dấu chấm phân cách hàng nghìn, không làm tròn
  return new Intl.NumberFormat(LOCALE, {
    useGrouping: true,
    minimumFractionDigits: 0,
    maximumFractionDigits: 20, // Giữ nguyên tất cả số thập phân
  }).format(num)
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
