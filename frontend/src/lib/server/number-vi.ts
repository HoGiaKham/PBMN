export const VI_LOCALE = "vi-VN";
const nf = (opts?: Intl.NumberFormatOptions) => new Intl.NumberFormat(VI_LOCALE, opts);

export function formatViDecimal(
  value: number,
  fractionDigits = 0,
  useGrouping = true
) {
  return nf({
    style: "decimal",
    useGrouping,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatViCurrency(
  value: number,
  currency: string = "VND",
  fractionDigits = 0
) {
  return nf({
    style: "currency",
    currency,
    currencyDisplay: "symbol",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/**
 * Parse chuỗi số vi-VN:
 * - Bỏ dấu ngàn `.`
 * - Đổi dấu thập phân `,` -> `.`
 * - Gỡ ký tự không hợp lệ
 * Trả về number hoặc null nếu không parse được.
 */
export function parseViNumber(raw: string): number | null {
  if (raw == null) return null;
  const cleaned = raw
    .toString()
    .trim()
    .replace(/\s+/g, "")
    .replace(/\./g, "") // bỏ dấu ngàn
    .replace(/,/g, ".") // thập phân
    .replace(/[^0-9.+-eE]/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}
