/**
 * Format utility functions
 */

/**
 * Format number to Vietnamese currency (VND)
 */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return "0₫"
  }

  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Format number with thousand separators
 */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined) {
    return "0"
  }

  return new Intl.NumberFormat("vi-VN").format(num)
}

/**
 * Format phone number
 */
export function formatPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return ""

  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, "")

  // Format as: 0xxx xxx xxx or +84 xxx xxx xxx
  if (cleaned.startsWith("84") && cleaned.length === 11) {
    return `+84 ${cleaned.slice(2, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`
  } else if (cleaned.startsWith("0") && cleaned.length === 10) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`
  }

  return phone
}

/**
 * Format date to Vietnamese format
 */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return ""

  const d = typeof date === "string" ? new Date(date) : date

  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

/**
 * Format datetime to Vietnamese format
 */
export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return ""

  const d = typeof date === "string" ? new Date(date) : date

  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/**
 * Format relative time (e.g., "2 giờ trước", "3 ngày trước")
 */
export function formatRelativeTime(date: string | Date | null | undefined): string {
  if (!date) return ""

  const d = typeof date === "string" ? new Date(date) : date
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (diffSec < 60) return "Vừa xong"
  if (diffMin < 60) return `${diffMin} phút trước`
  if (diffHour < 24) return `${diffHour} giờ trước`
  if (diffDay < 7) return `${diffDay} ngày trước`
  if (diffDay < 30) return `${Math.floor(diffDay / 7)} tuần trước`
  if (diffDay < 365) return `${Math.floor(diffDay / 30)} tháng trước`

  return `${Math.floor(diffDay / 365)} năm trước`
}

/**
 * Truncate text to a maximum length with ellipsis
 * @param text - Text to truncate
 * @param maxLength - Maximum length (default: 100)
 * @param suffix - Suffix to append when truncated (default: "...")
 * @returns Truncated text with suffix if needed
 */
export function truncateText(
  text: string | null | undefined,
  maxLength: number = 100,
  suffix: string = "...",
): string {
  if (!text) return "";
  
  if (text.length <= maxLength) {
    return text;
  }
  
  return text.substring(0, maxLength) + suffix;
}

