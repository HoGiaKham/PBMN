"use client"

import { createContext, useContext, ReactNode } from "react"
import { useConversations, ConversationFilters } from "@/hooks/useConversations"
import { FacebookConversation } from "@/features/facebook/types"

export interface ConversationsContextValue {
  conversations: FacebookConversation[]
  selectedId: number | undefined
  selectedConversation: FacebookConversation | undefined
  allTags: any[] // Tags được lấy từ ChannelSettingsContext
  filters: ConversationFilters
  isFetchingNextPage: boolean
  hasNextPage: boolean
  isLoading: boolean
  
  setSelectedId: (id: number | undefined, metadata?: any) => void
  updateFilters: (filters: Partial<ConversationFilters>) => void
  handleLoadMore: () => void
  handleSync: () => Promise<void>
  handleAssignTag: (conversationId: number, tagId: number) => Promise<void>
  handleUnassignTag: (conversationId: number, tagId: number) => Promise<void>
  handleAssignUser: (conversationId: number, userId: number) => Promise<void>
  handleUnassignUser: (conversationId: number) => Promise<void>
  getSettings: (channelId: number) => any // Expose getSettings để components có thể lấy users, tags, templates
  clearFilters: () => void
}

export const ConversationsContext = createContext<ConversationsContextValue | null>(null)

export function ConversationsProvider({
  children,
  channelIds,
  initialFilters,
}: {
  children: ReactNode
  channelIds: number[]
  initialFilters?: Partial<ConversationFilters>
}) {
  const conversationsData = useConversations({ channelIds, initialFilters })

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

