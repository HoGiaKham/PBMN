import { FacebookMessage } from "@/features/facebook/types"

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface GroupedMessage extends FacebookMessage {
  status?: "sending" | "sent" | "failed"
  tempId?: string
  showTimestamp?: boolean
  showDateSeparator?: boolean
  dateSeparatorText?: string
  isFirstInGroup?: boolean
}

export interface MessageGroup {
  messages: GroupedMessage[]
  timeKey: string // Format: "HH:mm" hoặc "DD/MM/YYYY"
  isToday: boolean
  isYesterday: boolean
  dateLabel: string
}

// ============================================================================
// SYSTEM MESSAGE DETECTION
// ============================================================================

// Regex patterns cho message hệ thống (Facebook template)
const SYSTEM_MESSAGE_PATTERNS: RegExp[] = [/^.+ đã (trả lời|nhấp vào) một quảng cáo\.$/i]

/**
 * Check if a message is a system message
 */
export function isSystemMessage(msg: FacebookMessage): boolean {
  if (!msg.message || msg.direction !== "outbound") return false
  return SYSTEM_MESSAGE_PATTERNS.some((pattern) => pattern.test(msg.message.trim()))
}

// ============================================================================
// TIME FORMATTING
// ============================================================================

/**
 * Format time for chat messages
 * - Hôm nay: chỉ hiển thị HH:mm
 * - Hôm qua/trước đó: hiển thị DD/MM/YYYY HH:mm
 */
export function formatChatMessageTime(sentAt: string | number | Date): string {
  const date = new Date(sentAt)
  const today = new Date()
  const pad = (n: number) => n.toString().padStart(2, "0")
  
  // Check nếu là hôm nay
  const messageDateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  
  const timeStr = `${pad(date.getHours())}:${pad(date.getMinutes())}`
  
  // Nếu là hôm nay → chỉ show giờ
  if (messageDateOnly.getTime() === todayOnly.getTime()) {
    return timeStr
  }
  
  // Nếu không phải hôm nay → show ngày + giờ
  const day = pad(date.getDate())
  const month = pad(date.getMonth() + 1)
  const year = date.getFullYear()
  
  return `${day}/${month}/${year} ${timeStr}`
}

// ============================================================================
// MESSAGE GROUPING
// ============================================================================

// Group messages by time proximity and date changes (Facebook-style)
export function groupMessagesByTime(messages: GroupedMessage[]): GroupedMessage[] {
  if (messages.length === 0) return []

  const result: GroupedMessage[] = []
  const TIME_THRESHOLD = 30 * 60 * 1000 // 30 minutes for same-day messages

  for (let i = 0; i < messages.length; i++) {
    const current = messages[i]
    const previous = messages[i - 1]
    const next = messages[i + 1]

    // Check if we need a date separator (first message or different day)
    const needsDateSeparator = shouldShowDateSeparator(current, previous)

    // Check if we should show timestamp (check NEXT message to show on LAST in group)
    const shouldShowTimestamp = shouldShowTimestampForMessage(current, next, TIME_THRESHOLD)

    // Check if this is the first message in a group (for avatar/name display)
    const isFirstInGroup = isFirstMessageInGroup(current, previous, TIME_THRESHOLD)

    result.push({
      ...current,
      showDateSeparator: needsDateSeparator,
      dateSeparatorText: needsDateSeparator ? getDateSeparatorText(current.sentAt) : undefined,
      showTimestamp: shouldShowTimestamp,
      isFirstInGroup: isFirstInGroup,
    })
  }

  return result
}

// ============================================================================
// HELPER FUNCTIONS (Private)
// ============================================================================

/**
 * Check if should show date separator between two messages
 */
function shouldShowDateSeparator(current: GroupedMessage, previous?: GroupedMessage): boolean {
  // Always show date separator for first message
  if (!previous) return true

  const currentDate = new Date(current.sentAt)
  const previousDate = new Date(previous.sentAt)

  // Show separator if different day
  return currentDate.toDateString() !== previousDate.toDateString()
}

/**
 * Get text for date separator (e.g., "Hôm nay", "Hôm qua", "DD/MM/YYYY")
 */
function getDateSeparatorText(sentAt: string | number | Date): string {
  const messageDate = new Date(sentAt)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  // Reset time for comparison
  const messageDateOnly = new Date(
    messageDate.getFullYear(),
    messageDate.getMonth(),
    messageDate.getDate(),
  )
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate())

  if (messageDateOnly.getTime() === todayOnly.getTime()) {
    return "Hôm nay"
  } else if (messageDateOnly.getTime() === yesterdayOnly.getTime()) {
    return "Hôm qua"
  } else {
    const day = messageDate.getDate().toString().padStart(2, "0")
    const month = (messageDate.getMonth() + 1).toString().padStart(2, "0")
    const year = messageDate.getFullYear()
    return `${day}/${month}/${year}`
  }
}

/**
 * Check if should show timestamp for a message
 * Now checks the NEXT message to show timestamp on the LAST message in group
 */
function shouldShowTimestampForMessage(
  current: GroupedMessage,
  next: GroupedMessage | undefined,
  threshold: number,
): boolean {
  // Last message always shows timestamp
  if (!next) return true

  const currentDate = new Date(current.sentAt)
  const nextDate = new Date(next.sentAt)

  // Show timestamp if next message is on different day
  if (currentDate.toDateString() !== nextDate.toDateString()) {
    return true
  }

  // Show timestamp if next message is from different sender
  if (current.direction !== next.direction) return true

  // Check time gap (30 minutes for same-day messages)
  const currentTime = currentDate.getTime()
  const nextTime = nextDate.getTime()

  // Show timestamp if gap between current and next > threshold
  return nextTime - currentTime > threshold
}

/**
 * Check if this is the first message in a group (for showing avatar/name)
 */
function isFirstMessageInGroup(
  current: GroupedMessage,
  previous: GroupedMessage | undefined,
  threshold: number,
): boolean {
  // First message always shows avatar/name
  if (!previous) return true

  const currentDate = new Date(current.sentAt)
  const previousDate = new Date(previous.sentAt)

  // Show avatar/name if different day
  if (currentDate.toDateString() !== previousDate.toDateString()) {
    return true
  }

  // Show avatar/name if different sender
  if (current.direction !== previous.direction) return true

  // Show avatar/name if time gap > threshold
  const currentTime = currentDate.getTime()
  const previousTime = previousDate.getTime()

  return currentTime - previousTime > threshold
}
