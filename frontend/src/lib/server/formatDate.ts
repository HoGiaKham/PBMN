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
 * Parse datetime string thành Date object với local time values
 * Hỗ trợ cả local datetime format (YYYY-MM-DDTHH:mm:ss.SSS) và ISO format (có Z)
 * Luôn trả về Date object với local time values chính xác (theo máy user)
 */
export function parseLocalDateTime(dateString: string): Date {
  const localMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{3}))?(?:Z)?$/)
  
  if (localMatch) {
    const [, year, month, day, hours, minutes, seconds, milliseconds = "0"] = localMatch
    return new Date(
      parseInt(year, 10),
      parseInt(month, 10) - 1, // month is 0-indexed
      parseInt(day, 10),
      parseInt(hours, 10),
      parseInt(minutes, 10),
      parseInt(seconds, 10),
      parseInt(milliseconds, 10)
    )
  }
  
  try {
    const tempDate = new Date(dateString)
    if (!isNaN(tempDate.getTime())) {
      if (dateString.includes("Z") || /[+-]\d{2}:\d{2}$/.test(dateString)) {
        return new Date(
          tempDate.getUTCFullYear(),
          tempDate.getUTCMonth(),
          tempDate.getUTCDate(),
          tempDate.getUTCHours(),
          tempDate.getUTCMinutes(),
          tempDate.getUTCSeconds(),
          tempDate.getUTCMilliseconds()
        )
      }
      return tempDate
    }
  } catch {
  }
  
  return new Date(dateString)
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

export function startOfNextDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0)
}
