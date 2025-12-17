import { type FacebookMessage } from "@/features/conversation/dtos"

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface MessageWithTempId extends FacebookMessage {
  tempId?: string
}

export interface GroupedMessage extends FacebookMessage {
  status?: "sending" | "sent" | "failed"
  tempId?: string
  errorMessage?: string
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
const SYSTEM_MESSAGE_PATTERNS: RegExp[] = [
  /^.+ đã (trả lời|nhấp vào) một quảng cáo\.$/i,
  /^Bạn đang phản hồi bình luận của người dùng về bài viết trên Trang của mình\. Xem bình luận\.\(https?:\/\/.+\)$/i,
]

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

// Group messages by time proximity (30 minutes max)
export function groupMessagesByTime(messages: GroupedMessage[]): GroupedMessage[] {
  if (messages.length === 0) return []

  const result: GroupedMessage[] = []
  const TIME_THRESHOLD = 30 * 60 * 1000 // 30 minutes for grouping messages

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
 * Check if should show time separator between two messages
 * Show separator if time gap > 1 hour
 */
function shouldShowDateSeparator(current: GroupedMessage, previous?: GroupedMessage): boolean {
  // Always show separator for first message
  if (!previous) return true

  const currentDate = new Date(current.sentAt)
  const previousDate = new Date(previous.sentAt)

  const TIME_GAP_THRESHOLD = 60 * 60 * 1000 // 1 hour

  // Show separator if time gap > 1 hour
  return currentDate.getTime() - previousDate.getTime() > TIME_GAP_THRESHOLD
}

/**
 * Get text for time separator - show detailed time
 */
function getDateSeparatorText(sentAt: string | number | Date): string {
  const messageDate = new Date(sentAt)
  const today = new Date()

  const pad = (n: number) => n.toString().padStart(2, "0")

  // Reset time for day comparison
  const messageDateOnly = new Date(
    messageDate.getFullYear(),
    messageDate.getMonth(),
    messageDate.getDate(),
  )
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  const timeStr = `${pad(messageDate.getHours())}:${pad(messageDate.getMinutes())}`

  // If today, show "Hôm nay" with time
  if (messageDateOnly.getTime() === todayOnly.getTime()) {
    return `Hôm nay ${timeStr}`
  }

  // If not today, show full date and time
  const day = pad(messageDate.getDate())
  const month = pad(messageDate.getMonth() + 1)
  const year = messageDate.getFullYear()

  // Check if same year
  const isSameYear = messageDate.getFullYear() === today.getFullYear()

  if (isSameYear) {
    return `${day}/${month} ${timeStr}`
  } else {
    return `${day}/${month}/${year} ${timeStr}`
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

  // Show timestamp if next message is from different sender
  if (current.direction !== next.direction) return true

  // Check time gap - show timestamp if gap > threshold (30 minutes)
  const currentTime = currentDate.getTime()
  const nextTime = nextDate.getTime()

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

  // Show avatar/name if different sender
  if (current.direction !== previous.direction) return true

  // Show avatar/name if time gap > threshold (30 minutes)
  const currentTime = currentDate.getTime()
  const previousTime = previousDate.getTime()

  return currentTime - previousTime > threshold
}

// ============================================================================
// MESSAGE KEY GENERATION
// ============================================================================

/**
 * Generate unique key for React component from message
 * Strategy:
 * 1. Optimistic messages: use tempId
 * 2. Real messages: use ID
 * 3. Fallback: use index (should not happen)
 */
export function getMessageUniqueKey(
  msg: MessageWithTempId,
  index: number,
): string {
  if (msg.tempId) {
    return `temp-${msg.tempId}`
  }
  if (msg.id) {
    return `msg-${msg.id}`
  }
  return `fallback-${index}`
}

// ============================================================================
// SYSTEM MESSAGE LINK EXTRACTION
// ============================================================================

export interface SystemMessageWithLink {
  text: string
  link: string | null
  linkText: string | null
}

/**
 * Extract link from system message
 * Example: "Bạn đang phản hồi bình luận của người dùng về bài viết trên Trang của mình. Xem bình luận.(https://facebook.com/...)"
 * Returns: { text: "Bạn đang phản hồi bình luận của người dùng về bài viết trên Trang của mình.", link: "https://...", linkText: "Xem bình luận" }
 */
export function extractSystemMessageLink(message: string): SystemMessageWithLink {
  // Pattern: "Text before link. Link text.(url)"
  const pattern = /^(.+)\s+(.*?)\.\((https?:\/\/.+)\)$/i
  const match = message.match(pattern)

  if (match) {
    const textBeforeLinkText = match[1].trim()
    const linkText = match[2].trim()
    const link = match[3].trim()

    return {
      text: `${textBeforeLinkText}.`,
      link: link,
      linkText: linkText,
    }
  }

  // No link found, return original message
  return {
    text: message,
    link: null,
    linkText: null,
  }
}
