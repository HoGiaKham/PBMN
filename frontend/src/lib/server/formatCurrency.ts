import { isNullOrEmpty } from "./isNullOrEmpty"
import { LOCALE } from "@/lib/constants"

/**
 * Format number to Vietnamese currency (VND)
 * Gộp từ formatCurrency và formatMoney - sử dụng currency style với VND
 */
export function formatCurrency(value?: number | string | null): string {
  if (isNullOrEmpty(value)) return "-"
  const number = Number(value)
  return number.toLocaleString(LOCALE, {
    style: "currency",
    currency: "VND",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}