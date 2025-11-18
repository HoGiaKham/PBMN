import { FacebookConversation } from "@/features/conversation/types"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"

interface ConversationFilterOptions {
  searchValue?: string
  selectedTagIds?: string[]
  filterUnread?: boolean
  filterHasPhone?: boolean | undefined
  filterReadByMe?: boolean
  timeFrom?: Date | null
  timeTo?: Date | null
  currentUserId?: string // Để check readByMe filter
}

/**
 * Check xem conversation có match với filters hiện tại không
 * Dùng để quyết định có nên insert conversation mới từ socket vào list không
 *
 * @param conversation - Conversation cần check
 * @param options - Filter options
 * @returns true nếu match tất cả filters, false nếu không match
 */
export function doesConversationMatchFilters(
  conversation: FacebookConversation,
  options: ConversationFilterOptions,
): boolean {
  const {
    searchValue,
    selectedTagIds = [],
    filterUnread = false,
    filterHasPhone,
    filterReadByMe = false,
    timeFrom,
    timeTo,
    currentUserId,
  } = options

  // Check search filter
  if (searchValue && searchValue.trim()) {
    const term = searchValue.toLowerCase().trim()
    const matchesSearch =
      conversation.id.includes(term) ||
      conversation.psid?.toLowerCase().includes(term) ||
      conversation.userName?.toLowerCase().includes(term) ||
      conversation.snippet?.toLowerCase().includes(term)
    if (!matchesSearch) {
      return false // Không match search
    }
  }

  // Check tags filter
  if (selectedTagIds.length > 0) {
    const conversationTagIds = conversation.tags?.map((t) => t.id) || []
    const hasMatchingTag = selectedTagIds.some((tagId) => conversationTagIds.includes(tagId))
    if (!hasMatchingTag) {
      return false // Không match tags
    }
  }

  // Check unread filter
  if (filterUnread) {
    const isUnread =
      !conversation.isRead || (conversation.unreadCount && conversation.unreadCount > 0)
    if (!isUnread) {
      return false // Không match unread
    }
  }

  // Check hasPhone filter
  if (filterHasPhone !== undefined) {
    const normalizedPhones = flattenPhoneNumberVariants(conversation.phoneNumbers)
    const hasPhone = normalizedPhones.length > 0
    if (filterHasPhone !== hasPhone) {
      return false // Không match hasPhone
    }
  }

  // Check readByMe filter
  if (filterReadByMe && currentUserId) {
    const readByMe =
      conversation.seenBy?.some((seen) => seen.userId === currentUserId) || false
    if (!readByMe) {
      return false // Không match readByMe
    }
  }

  // Check time filter
  if (timeFrom || timeTo) {
    const lastMessageAt = conversation.lastMessageAt
      ? new Date(conversation.lastMessageAt).getTime()
      : null
    if (timeFrom && lastMessageAt && lastMessageAt < timeFrom.getTime()) {
      return false // Không match timeFrom
    }
    if (timeTo && lastMessageAt && lastMessageAt > timeTo.getTime()) {
      return false // Không match timeTo
    }
  }

  // Match tất cả filters
  return true
}
