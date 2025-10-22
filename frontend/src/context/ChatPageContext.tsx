"use client"

import { getAllTags } from "@/features/conversation-tags"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import { FacebookMessage } from "@/features/facebook/dto"
import { FacebookConversation } from "@/features/facebook/types"
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react"

interface ChatPageContextValue {
  // State
  conversations: FacebookConversation[]
  selectedConversation: FacebookConversation | undefined
  selectedId: number | undefined
  messages: FacebookMessage[]
  loadingMessages: boolean
  loading: boolean
  allTags: Tag[]
  loadingTags: boolean
  // Actions
  setConversations: (
    c: FacebookConversation[] | ((prev: FacebookConversation[]) => FacebookConversation[]),
  ) => void
  updateConversation: (c: FacebookConversation) => void
  updateConversationWithTags: (c: FacebookConversation) => void
  assignTagToConversation: (conversationId: number, tag: Tag) => void
  unassignTagFromConversation: (conversationId: number, tagId: number) => void
  setMessages: (m: FacebookMessage[] | ((prev: FacebookMessage[]) => FacebookMessage[])) => void
  addMessage: (m: FacebookMessage) => void
  setLoadingMessages: (l: boolean) => void
  setLoading: (l: boolean) => void
  refreshTags: () => Promise<void>
}

const ChatPageContext = createContext<ChatPageContextValue | null>(null)

export function ChatPageProvider({
  children,
  selectedId,
}: {
  children: ReactNode
  selectedId?: number
}) {
  const [conversations, setConversations] = useState<FacebookConversation[]>([])
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loading, setLoading] = useState(false)
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [loadingTags, setLoadingTags] = useState(false)

  // Load all tags khi mount
  useEffect(() => {
    loadTags()
  }, [])

  const loadTags = async () => {
    setLoadingTags(true)
    try {
      const tags = await getAllTags()
      setAllTags(tags)
    } catch (error) {
      console.error("Failed to load tags:", error)
    } finally {
      setLoadingTags(false)
    }
  }

  const refreshTags = useCallback(async () => {
    await loadTags()
  }, [])

  // Tìm conversation đã chọn - memo để tránh recompute
  const selectedConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId),
    [conversations, selectedId],
  )

  // Update 1 conversation từ socket - merge data, không ảnh hưởng tags
  const updateConversation = useCallback((updated: FacebookConversation) => {
    setConversations((prev) => {
      const map = new Map<number, FacebookConversation>()
      prev.forEach((c) => {
        if (c.id === updated.id) {
          // Merge data, giữ lại tags từ conversation cũ
          map.set(c.id, { ...c, ...updated, tags: c.tags })
        } else {
          map.set(c.id, c)
        }
      })
      // Nếu conversation chưa tồn tại, thêm mới
      if (!map.has(updated.id)) {
        map.set(updated.id, updated)
      }
      // Sort theo thời gian - ưu tiên lastInboundMessageAt như backend
      return Array.from(map.values()).sort((a, b) => {
        // Sort theo lastInboundMessageAt trước (DESC)
        const aInboundTime = new Date(a.lastInboundMessageAt || 0).getTime()
        const bInboundTime = new Date(b.lastInboundMessageAt || 0).getTime()

        if (aInboundTime !== bInboundTime) {
          return bInboundTime - aInboundTime
        }

        // Nếu lastInboundMessageAt bằng nhau, sort theo lastMessageAt (DESC)
        const aLastTime = new Date(a.lastMessageAt || a.createdAt || 0).getTime()
        const bLastTime = new Date(b.lastMessageAt || b.createdAt || 0).getTime()
        return bLastTime - aLastTime
      })
    })
  }, [])

  // Update conversation bao gồm cả tags - dùng khi assign/unassign tags
  const updateConversationWithTags = useCallback((updated: FacebookConversation) => {
    setConversations((prev) => {
      const map = new Map<number, FacebookConversation>()
      prev.forEach((c) => {
        if (c.id === updated.id) {
          // Merge data, update cả tags
          map.set(c.id, { ...c, ...updated })
        } else {
          map.set(c.id, c)
        }
      })
      // Nếu conversation chưa tồn tại, thêm mới
      if (!map.has(updated.id)) {
        map.set(updated.id, updated)
      }
      // Sort theo thời gian - ưu tiên lastInboundMessageAt như backend
      return Array.from(map.values()).sort((a, b) => {
        // Sort theo lastInboundMessageAt trước (DESC)
        const aInboundTime = new Date(a.lastInboundMessageAt || 0).getTime()
        const bInboundTime = new Date(b.lastInboundMessageAt || 0).getTime()

        if (aInboundTime !== bInboundTime) {
          return bInboundTime - aInboundTime
        }

        // Nếu lastInboundMessageAt bằng nhau, sort theo lastMessageAt (DESC)
        const aLastTime = new Date(a.lastMessageAt || a.createdAt || 0).getTime()
        const bLastTime = new Date(b.lastMessageAt || b.createdAt || 0).getTime()
        return bLastTime - aLastTime
      })
    })
  }, [])

  // Gắn tag vào conversation (realtime update từ socket)
  const assignTagToConversation = useCallback((conversationId: number, tag: Tag) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          const existingTags = c.tags || []
          // Tránh duplicate tag
          if (existingTags.some((t) => t.id === tag.id)) {
            return c
          }
          return { ...c, tags: [...existingTags, tag] }
        }
        return c
      }),
    )
  }, [])

  // Gỡ tag khỏi conversation (realtime update từ socket)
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

  const value = useMemo<ChatPageContextValue>(
    () => ({
      conversations,
      selectedConversation,
      selectedId,
      messages,
      loadingMessages,
      loading,
      allTags,
      loadingTags,
      setConversations,
      updateConversation,
      updateConversationWithTags,
      assignTagToConversation,
      unassignTagFromConversation,
      setMessages,
      addMessage,
      setLoadingMessages,
      setLoading,
      refreshTags,
    }),
    [
      conversations,
      selectedConversation,
      selectedId,
      messages,
      loadingMessages,
      loading,
      allTags,
      loadingTags,
      updateConversation,
      updateConversationWithTags,
      assignTagToConversation,
      unassignTagFromConversation,
      addMessage,
      refreshTags,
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
