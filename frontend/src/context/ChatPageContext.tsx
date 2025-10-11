"use client"

import { FacebookMessage } from "@/features/facebook/dto"
import { FacebookConversation } from "@/features/facebook/types"
import { createContext, useContext, ReactNode, useCallback, useState, useMemo } from "react"

interface ChatPageContextValue {
  // State
  conversations: FacebookConversation[]
  selectedConversation: FacebookConversation | undefined
  selectedId: number | undefined
  messages: FacebookMessage[]
  loadingMessages: boolean
  loading: boolean
  // Actions
  setConversations: (
    c: FacebookConversation[] | ((prev: FacebookConversation[]) => FacebookConversation[]),
  ) => void
  updateConversation: (c: FacebookConversation) => void
  updateConversationWithTags: (c: FacebookConversation) => void
  setMessages: (m: FacebookMessage[] | ((prev: FacebookMessage[]) => FacebookMessage[])) => void
  addMessage: (m: FacebookMessage) => void
  setLoadingMessages: (l: boolean) => void
  setLoading: (l: boolean) => void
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
      // Sort theo thời gian
      return Array.from(map.values()).sort(
        (a, b) =>
          new Date(b.lastMessageAt || b.createdAt || 0).getTime() -
          new Date(a.lastMessageAt || a.createdAt || 0).getTime(),
      )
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
      // Sort theo thời gian
      return Array.from(map.values()).sort(
        (a, b) =>
          new Date(b.lastMessageAt || b.createdAt || 0).getTime() -
          new Date(a.lastMessageAt || a.createdAt || 0).getTime(),
      )
    })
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
      setConversations,
      updateConversation,
      updateConversationWithTags,
      setMessages,
      addMessage,
      setLoadingMessages,
      setLoading,
    }),
    [
      conversations,
      selectedConversation,
      selectedId,
      messages,
      loadingMessages,
      loading,
      updateConversation,
      updateConversationWithTags,
      addMessage,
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
