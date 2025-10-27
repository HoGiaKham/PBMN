"use client"

import { getChannelSettingsBatch } from "@/features/channel/services/channel-service"
import { ChannelSettingsDto } from "@/features/channel/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { FacebookMessage } from "@/features/facebook/dto"
import { FacebookConversation } from "@/features/facebook/types"
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

interface ChatPageContextValue {
  // State
  conversations: FacebookConversation[] // Raw conversations (all)
  filteredConversations: FacebookConversation[] // Filtered for render
  selectedConversation: FacebookConversation | undefined
  selectedId: number | undefined
  messages: FacebookMessage[]
  loadingMessages: boolean
  loading: boolean
  loadingSettings: boolean
  allTags: Tag[]
  // Actions
  setConversations: (
    c: FacebookConversation[] | ((prev: FacebookConversation[]) => FacebookConversation[]),
  ) => void
  setSelectedId: (id: number | undefined) => void
  setSearchTerm: (term: string) => void
  updateConversation: (c: FacebookConversation, options?: { skipSort?: boolean }) => void
  updateConversationWithTags: (c: FacebookConversation) => void
  assignTagToConversation: (conversationId: number, tag: Tag) => void
  unassignTagFromConversation: (conversationId: number, tagId: number) => void
  setMessages: (m: FacebookMessage[] | ((prev: FacebookMessage[]) => FacebookMessage[])) => void
  addMessage: (m: FacebookMessage) => void
  setLoadingMessages: (l: boolean) => void
  setLoading: (l: boolean) => void
  refreshSettings: () => Promise<void>
  // Getters
  getSettings: (channelId: number) => ChannelSettingsDto | undefined
}

const ChatPageContext = createContext<ChatPageContextValue | null>(null)

export function ChatPageProvider({
  children,
  channelIds
}: {
  children: ReactNode
  channelIds?: number[]
}) {
  const [conversations, setConversations] = useState<FacebookConversation[]>([])
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined)
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useState<Record<number, ChannelSettingsDto>>({})
  const [loadingSettings, setLoadingSettings] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const prevSelectedIdRef = useRef<number | undefined>(selectedId)

  const allTags = useMemo(() => {
    return conversations.flatMap((conversation) => conversation.tags || [])
  }, [conversations])

  // Getter: Lấy settings của 1 channel - O(1)
  const getSettings = useCallback((channelId: number): ChannelSettingsDto | undefined => {
    return settings[channelId]
  }, [settings])

  // Load settings khi channelIds thay đổi
  useEffect(() => {
    if (channelIds && channelIds.length > 0) {
      loadSettings()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelIds])

  const loadSettings = async () => {
    if (!channelIds || channelIds.length === 0) return

    setLoadingSettings(true)
    try {
      // Gọi API với batch loading (tự động chia 20 ids/batch)
      const settingsData = await getChannelSettingsBatch(channelIds)
      setSettings(settingsData)
    } catch (error) {
      console.error("Failed to load settings:", error)
    } finally {
      setLoadingSettings(false)
    }
  }

  const refreshSettings = useCallback(async () => {
    if (!channelIds || channelIds.length === 0) return

    setLoadingSettings(true)
    try {
      const settingsData = await getChannelSettingsBatch(channelIds)
      setSettings(settingsData)
    } catch (error) {
      console.error("Failed to load settings:", error)
    } finally {
      setLoadingSettings(false)
    }
  }, [channelIds])

  // Helper: Tính priority score cho conversation (cao hơn = ưu tiên hơn)
  // Logic marketing: Customer messages > Unread > Recent activity
  const getConversationPriority = useCallback((conv: FacebookConversation) => {
    const hasInbound = !!conv.lastInboundMessageAt
    const isUnread = !conv.isRead || (conv.unreadCount && conv.unreadCount > 0)
    const lastInboundTime = new Date(conv.lastInboundMessageAt || 0).getTime()
    const lastMessageTime = new Date(conv.lastMessageAt || conv.createdAt || 0).getTime()

    // Priority levels (4 tiers):
    // 1. Has inbound + unread (customer vừa nhắn chưa xem) - URGENT
    // 2. Has inbound + read (customer đã nhắn, đã xem)
    // 3. No inbound + unread (chỉ gửi đi, có unread từ system)
    // 4. No inbound + read (chỉ gửi đi, đã xem)

    let priorityTier = 0
    if (hasInbound && isUnread)
      priorityTier = 4 // Highest
    else if (hasInbound && !isUnread) priorityTier = 3
    else if (!hasInbound && isUnread) priorityTier = 2
    else priorityTier = 1 // Lowest

    return {
      tier: priorityTier,
      lastInboundTime,
      lastMessageTime,
    }
  }, [])

  // Helper: So sánh 2 conversations để xác định thứ tự
  // Return true nếu conv1 nên đứng TRƯỚC conv2
  const shouldPlaceBefore = useCallback(
    (conv1: FacebookConversation, conv2: FacebookConversation) => {
      const p1 = getConversationPriority(conv1)
      const p2 = getConversationPriority(conv2)

      // So sánh tier trước
      if (p1.tier !== p2.tier) return p1.tier > p2.tier

      // Cùng tier -> so sánh inbound time (nếu có)
      if (p1.lastInboundTime !== p2.lastInboundTime) {
        return p1.lastInboundTime > p2.lastInboundTime
      }

      // Cuối cùng so sánh last message time
      return p1.lastMessageTime > p2.lastMessageTime
    },
    [getConversationPriority],
  )

  // Reusable: Tìm vị trí đúng và chèn conversation
  const insertConversationSorted = useCallback(
    (list: FacebookConversation[], conversation: FacebookConversation): FacebookConversation[] => {
      // Tìm vị trí: conversation đầu tiên mà conv hiện tại nên đứng trước
      const insertIndex = list.findIndex((c) => shouldPlaceBefore(conversation, c))

      if (insertIndex === -1) {
        // Không tìm thấy -> chèn vào cuối
        return [...list, conversation]
      } else {
        // Chèn vào giữa
        return [...list.slice(0, insertIndex), conversation, ...list.slice(insertIndex)]
      }
    },
    [shouldPlaceBefore],
  )

  // Filter conversations theo search term - đơn giản
  const filteredConversations = useMemo(() => {
    if (!searchTerm || !searchTerm.trim()) return conversations

    const term = searchTerm.toLowerCase().trim()

    return conversations.filter((conv) => {
      // Search theo ID, PSID, userName, snippet
      return (
        conv.id.toString().includes(term) ||
        conv.psid?.toLowerCase().includes(term) ||
        conv.userName?.toLowerCase().includes(term) ||
        conv.snippet?.toLowerCase().includes(term)
      )
    })
  }, [conversations, searchTerm])

  // Tìm conversation đã chọn - memo để tránh recompute
  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId),
    [conversations, selectedId],
  )

  // Update 1 conversation từ socket - merge data, không ảnh hưởng tags
  const updateConversation = useCallback(
    (updated: FacebookConversation, options?: { skipSort?: boolean }) => {
      setConversations((prev) => {
        const existingIndex = prev.findIndex((c) => c.id === updated.id)

        // Merge data, giữ tags từ conversation cũ
        const merged =
          existingIndex !== -1
            ? { ...prev[existingIndex], ...updated, tags: prev[existingIndex].tags }
            : updated

        // ⚠️ IMPORTANT: Nếu skipSort=true hoặc đang select conversation này, chỉ update data, KHÔNG re-sort
        // Re-sort sẽ làm conversation trôi xuống khi user đang xem
        if (options?.skipSort || merged.id === selectedId) {
          // Update in-place, giữ nguyên vị trí
          if (existingIndex !== -1) {
            return prev.map((c, i) => (i === existingIndex ? merged : c))
          }
          // Nếu conversation chưa tồn tại, thêm vào đầu
          return [merged, ...prev]
        }

        // Conversation khác hoặc mới -> remove và insert lại đúng vị trí
        const listWithoutItem =
          existingIndex !== -1 ? prev.filter((_, i) => i !== existingIndex) : prev

        return insertConversationSorted(listWithoutItem, merged)
      })
    },
    [insertConversationSorted, selectedId],
  )

  // Update conversation bao gồm cả tags - dùng khi assign/unassign tags
  // Chỉ update tags, vị trí có thể thay đổi nếu update ảnh hưởng đến sort criteria
  const updateConversationWithTags = useCallback(
    (updated: FacebookConversation) => {
      setConversations((prev) => {
        const existingIndex = prev.findIndex((c) => c.id === updated.id)

        if (existingIndex === -1) {
          // Conversation chưa tồn tại -> thêm mới với tags
          return insertConversationSorted(prev, updated)
        }

        // Merge data với tags mới
        const merged = { ...prev[existingIndex], ...updated }

        // ⚠️ IMPORTANT: Nếu đang select conversation này, update in-place
        if (merged.id === selectedId) {
          return prev.map((c, i) => (i === existingIndex ? merged : c))
        }

        // Conversation khác -> remove và insert lại đúng vị trí
        const listWithoutItem = prev.filter((_, i) => i !== existingIndex)
        return insertConversationSorted(listWithoutItem, merged)
      })
    },
    [insertConversationSorted, selectedId],
  )

  // Assign tag cho conversation
  const assignTagToConversation = useCallback((conversationId: number, tag: Tag) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          const existingTags = c.tags || []
          return { ...c, tags: [...existingTags, tag] }
        }
        return c
      }),
    )
  }, [])

  // Unassign tag khỏi conversation
  const unassignTagFromConversation = useCallback((conversationId: number, tagId: number) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          const existingTags = c.tags || []
          return { ...c, tags: existingTags.filter((t) => t.id !== tagId) }
        }
        return c
      }),
    )
  }, [])

  // Thêm message - tránh duplicate
  const addMessage = useCallback((msg: FacebookMessage) => {
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
  }, [])

  // Re-sort conversation cũ khi user chuyển sang conversation khác
  useEffect(() => {
    const prevId = prevSelectedIdRef.current

    // Khi selectedId thay đổi và có prevId
    if (prevId && prevId !== selectedId) {
      setConversations((prev) => {
        const conv = prev.find((c) => c.id === prevId)
        if (!conv) return prev

        // Remove conversation cũ
        const listWithout = prev.filter((c) => c.id !== prevId)

        // Tìm vị trí đúng theo priority
        const convPriority = getConversationPriority(conv)
        const insertIndex = listWithout.findIndex((c) => {
          const cPriority = getConversationPriority(c)

          if (convPriority.tier !== cPriority.tier) return convPriority.tier > cPriority.tier
          if (convPriority.lastInboundTime !== cPriority.lastInboundTime) {
            return convPriority.lastInboundTime > cPriority.lastInboundTime
          }
          return convPriority.lastMessageTime > cPriority.lastMessageTime
        })

        // Insert vào vị trí đúng
        if (insertIndex === -1) {
          return [...listWithout, conv]
        } else {
          return [...listWithout.slice(0, insertIndex), conv, ...listWithout.slice(insertIndex)]
        }
      })
    }

    // Update ref
    prevSelectedIdRef.current = selectedId
  }, [selectedId, getConversationPriority])

  const value = useMemo<ChatPageContextValue>(
    () => ({
      conversations,
      filteredConversations,
      selectedConversation,
      selectedId,
      messages,
      loadingMessages,
      loading,
      loadingSettings,
      setConversations,
      setSelectedId,
      setSearchTerm,
      updateConversation,
      updateConversationWithTags,
      assignTagToConversation,
      unassignTagFromConversation,
      setMessages,
      addMessage,
      setLoadingMessages,
      setLoading,
      refreshSettings,
      getSettings,
      allTags,
    }),
    [
      conversations,
      filteredConversations,
      selectedConversation,
      selectedId,
      messages,
      loadingMessages,
      loading,
      loadingSettings,
      updateConversation,
      updateConversationWithTags,
      assignTagToConversation,
      unassignTagFromConversation,
      addMessage,
      refreshSettings,
      getSettings,
      allTags,
    ],
  )

  return <ChatPageContext.Provider value={value}>{children}</ChatPageContext.Provider>
}

export function useChatPageContext() {
  const ctx = useContext(ChatPageContext)
  if (!ctx) throw new Error("useChatPageContext must be used within ChatPageProvider")
  return ctx
}

// Selector hooks - chỉ rerender khi data liên quan thay đổi
export function useConversations() {
  const { conversations, setConversations, updateConversation } = useChatPageContext()
  return useMemo(
    () => ({ conversations, setConversations, updateConversation }),
    [conversations, setConversations, updateConversation],
  )
}

export function useSelectedConversation() {
  const { selectedConversation, selectedId } = useChatPageContext()
  return useMemo(
    () => ({ conversation: selectedConversation, selectedId }),
    [selectedConversation, selectedId],
  )
}

export function useChatMessages() {
  const { messages, loadingMessages, setMessages, addMessage, setLoadingMessages } =
    useChatPageContext()
  return useMemo(
    () => ({ messages, loadingMessages, setMessages, addMessage, setLoadingMessages }),
    [messages, loadingMessages, setMessages, addMessage, setLoadingMessages],
  )
}

export function useChatSyncState() {
  const { loading, setLoading } = useChatPageContext()
  return useMemo(() => ({ loading, setLoading }), [loading, setLoading])
}
