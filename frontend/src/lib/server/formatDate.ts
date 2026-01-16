import { LOCALE } from "@/lib/constants"

export function formatDate(
  inputDate: Date | string | number | null,
  pattern = "HH:mm dd/MM/yyyy",
): string {
  if (inputDate === null) return ""
  const date = new Date(inputDate)
  if (isNaN(date.getTime())) return ""

  const pad = (n: number) => n.toString().padStart(2, "0")

  const map: Record<string, string> = {
    dd: pad(date.getDate()),
    MM: pad(date.getMonth() + 1),
    yyyy: date.getFullYear().toString(),
    HH: pad(date.getHours()),
    mm: pad(date.getMinutes()),
    ss: pad(date.getSeconds()),
  }

  return pattern.replace(/dd|MM|yyyy|HH|mm|ss/g, (match) => map[match])
}

export function formatMessageTime(sentAt: string | number | Date): string {
  const date = new Date(sentAt)
  const now = new Date()

  const diffMs = now.getTime() - date.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) {
    return "vừa xong"
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} phút trước`
  }
  if (diffHours < 24) {
    return `${diffHours} giờ trước`
  }
  if (diffDays < 7) {
    return `${diffDays} ngày trước`
  }

  // Nếu muốn hiển thị giờ và ngày cụ thể
  return date.toLocaleString(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

/**
 * Format Date to ISO string nhưng giữ nguyên LOCAL datetime (không convert timezone)
 * Backend sẽ tự convert timezone, client chỉ cần truyền local datetime
 * Format: YYYY-MM-DDTHH:mm:ss.SSS (local time, không có Z)
 */
export function formatLocalDateTime(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  const seconds = String(date.getSeconds()).padStart(2, "0")
  const milliseconds = String(date.getMilliseconds()).padStart(3, "0")

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}`
}

/**
 * Get start of day (00:00:00) for a given date
 * Backend range helper: from: start of day (00:00:00)
 */
export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

/**
 * Get start of next day (00:00:00) for a given date
 * Backend range helper: to: start of next day (00:00:00) - exclusive
 */
export function startOfNextDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0)
}
