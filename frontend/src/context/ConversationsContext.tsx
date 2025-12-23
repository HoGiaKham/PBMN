"use client"

import type { ChannelSettingsDto } from "@/features/channel/types"
import type { FacebookConversation } from "@/features/conversation/types"
import { useConversations, type ConversationFilters } from "@/hooks/useConversations"
import { createContext, useContext, type ReactNode } from "react"

export interface ConversationsContextValue {
  conversations: FacebookConversation[]
  selectedId: string | undefined
  selectedConversation: FacebookConversation | undefined
  allTags: any[] // Tags được lấy từ ChannelSettingsContext
  filters: ConversationFilters
  isFetchingNextPage: boolean
  hasNextPage: boolean
  isLoading: boolean
  isRefetching: boolean

  setSelectedId: (id: string | undefined, metadata?: any) => void
  updateFilters: (filters: Partial<ConversationFilters>) => void
  handleLoadMore: () => void
  handleSync: () => Promise<void>
  handleAssignTag: (conversationId: string, tagId: string) => Promise<void>
  handleUnassignTag: (conversationId: string, tagId: string) => Promise<void>
  handleAssignUser: (conversationId: string, userId: string) => Promise<void>
  handleUnassignUser: (conversationId: string) => Promise<void>
  getSettings: (channelId: string) => ChannelSettingsDto | undefined
  clearFilters: () => void
  updateConversation: (conversationId: string, updates: Partial<FacebookConversation>) => void
}

export const ConversationsContext = createContext<ConversationsContextValue | null>(null)

export function ConversationsProvider({
  children,
  id,
  type,
  initialFilters,
}: {
  children: ReactNode
  id: string
  type: "channel" | "group"
  initialFilters?: Partial<ConversationFilters>
}) {
  const conversationsData = useConversations({ id, type, initialFilters })

  // Tags được quản lý bởi ChannelSettingsContext
  // Conversation updates (bao gồm tags) sẽ được xử lý bởi conversation:update event trong useConversations

  return (
    <ConversationsContext.Provider value={conversationsData}>
      {children}
    </ConversationsContext.Provider>
  )
}

export function useConversationsContext() {
  const context = useContext(ConversationsContext)
  if (!context) {
    throw new Error("useConversationsContext must be used within ConversationsProvider")
  }
  return context
}
