import { FacebookMessage } from "@/features/facebook/types"

export interface GroupedMessage extends FacebookMessage {
  status?: 'sending' | 'sent' | 'failed'
  tempId?: string
  showTimestamp?: boolean
  showDateSeparator?: boolean
  dateSeparatorText?: string
}

export interface MessageGroup {
  messages: GroupedMessage[]
  timeKey: string // Format: "HH:mm" hoặc "DD/MM/YYYY"
  isToday: boolean
  isYesterday: boolean
  dateLabel: string
}

// Group messages by time proximity and date changes
export function groupMessagesByTime(messages: GroupedMessage[]): GroupedMessage[] {
  if (messages.length === 0) return []

  const result: GroupedMessage[] = []
  const TIME_THRESHOLD = 5 * 60 * 1000 // 5 minutes in milliseconds

  for (let i = 0; i < messages.length; i++) {
    const current = messages[i]
    const previous = messages[i - 1]

    // Check if we need a date separator
    const needsDateSeparator = shouldShowDateSeparator(current, previous)
    
    // Check if we should show timestamp
    const shouldShowTimestamp = shouldShowTimestampForMessage(current, previous, TIME_THRESHOLD)

    result.push({
      ...current,
      showDateSeparator: needsDateSeparator,
      dateSeparatorText: needsDateSeparator ? getDateSeparatorText(current.sentAt) : undefined,
      showTimestamp: shouldShowTimestamp,
    })
  }

  return result
}

function shouldShowDateSeparator(current: GroupedMessage, previous?: GroupedMessage): boolean {
  if (!previous) return false

  const currentDate = new Date(current.sentAt)
  const previousDate = new Date(previous.sentAt)

  // Different day
  return currentDate.toDateString() !== previousDate.toDateString()
}

function shouldShowTimestampForMessage(
  current: GroupedMessage, 
  previous: GroupedMessage | undefined, 
  threshold: number
): boolean {
  if (!previous) return true // First message always shows timestamp

  // Different sender always shows timestamp
  if (current.direction !== previous.direction) return true

  // Check time gap
  const currentTime = new Date(current.sentAt).getTime()
  const previousTime = new Date(previous.sentAt).getTime()
  
  return (currentTime - previousTime) > threshold
}

function getDateSeparatorText(dateString: string): string {
  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  // Reset time to compare only dates
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate())

  if (dateOnly.getTime() === todayOnly.getTime()) {
    return "Hôm nay"
  } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
    return "Hôm qua"
  } else {
    // Format: "Thứ X, DD/MM/YYYY"
    const days = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']
    const dayName = days[date.getDay()]
    const day = date.getDate().toString().padStart(2, '0')
    const month = (date.getMonth() + 1).toString().padStart(2, '0')
    const year = date.getFullYear()
    
    return `${dayName}, ${day}/${month}/${year}`
  }
}
