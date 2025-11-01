"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { InfiniteData, useQueryClient } from "@tanstack/react-query"
import { Tag } from "@/features/conversation-tags"
import { assignTag as assignTagApi, unassignTag as unassignTagApi } from "@/features/conversation-tags"
import { addAssign, removeAssign } from "@/features/facebook/services/facebook-conversation-service"
import { FacebookConversation } from "@/features/facebook/types"
import { useConversationInfiniteQuery } from "@/hooks/queries/useConversationQuery"
import { FACEBOOK_CONVERSATIONS_KEY, FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY } from "@/lib/constants"
import { useChatMessage, useConversationUpdate, useChanges, ChangeItem } from "@/context/ChatEventContext"
import { useChannelSettingsContext } from "@/context/ChannelSettingsContext"
import { showToast } from "@/components/common/ToastMessage"
import { syncFacebookMessages } from "@/features/facebook/services/facebook-message-service"
import { markConversationAsRead } from "@/features/facebook/services/facebook-conversation-service"
import { TimePreset } from "@/components/common/chat/conversation-time-filter/types"

export interface ConversationFilters {
  search?: string
  tagIds?: string[]
  unread?: boolean
  hasPhone?: boolean
  readByMe?: boolean
  fromDate?: Date | null
  toDate?: Date | null
  timePreset?: TimePreset | null
}

interface UseConversationsProps {
  channelIds: number[]
  initialFilters?: Partial<ConversationFilters>
}

interface UseConversationsReturn {
  conversations: FacebookConversation[]
  selectedId: number | undefined
  selectedConversation: FacebookConversation | undefined
  allTags: Tag[]
  filters: ConversationFilters
  isFetchingNextPage: boolean
  hasNextPage: boolean
  isLoading: boolean
  queryKey: any[] // Expose query key để ConversationsContext có thể dùng
  
  setSelectedId: (id: number | undefined) => void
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

export function useConversations({ 
  channelIds, 
  initialFilters = {} 
}: UseConversationsProps): UseConversationsReturn {
  const queryClient = useQueryClient()
  const { allTags, getSettings } = useChannelSettingsContext()
  const [filters, setFilters] = useState<ConversationFilters>(() => ({
    tagIds: [],
    search: "",
    ...initialFilters,
  }))
  const [selectedId, setSelectedIdState] = useState<number | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const prevSelectedIdRef = useRef<number | undefined>(undefined)

  const isGroupMode = channelIds.length > 1

  const queryParams = useMemo(() => {
    const baseParams = {
      search: filters.search,
      tagIds: filters.tagIds && filters.tagIds.length > 0 ? filters.tagIds : undefined,
      unread: filters.unread,
      hasPhone: filters.hasPhone,
      readByMe: filters.readByMe,
      fromDate: filters.fromDate || undefined, // Convert null to undefined
      toDate: filters.toDate || undefined, // Convert null to undefined
      limit: 50,
      page: 1,
    }

    if (isGroupMode) {
      return {
        ...baseParams,
        channelIds: channelIds,
      }
    }
    return {
      ...baseParams,
      channelId: channelIds[0],
    }
  }, [channelIds, filters, isGroupMode])

  // Compute queryKey từ params
  const queryKey = useMemo(() => {
    return isGroupMode 
      ? [FACEBOOK_CONVERSATIONS_BY_GROUPS_KEY, queryParams]
      : [FACEBOOK_CONVERSATIONS_KEY, queryParams]
  }, [isGroupMode, queryParams])

  // Dùng chung một hook cho cả single và group mode
  const query = useConversationInfiniteQuery(queryParams)

  const conversations = useMemo(() => {
    if (!query.data) return []
    return query.data.pages.flatMap(page => page.data)
  }, [query.data])

  // Wrapper setSelectedId để mark as read khi select conversation
  const setSelectedId = useCallback((id: number | undefined) => {
    const prevId = prevSelectedIdRef.current
    
    // Update state ngay lập tức để không block UI
    setSelectedIdState(id)
    prevSelectedIdRef.current = id

    // Nếu có conversation cũ và chuyển sang conversation khác
    if (prevId && prevId !== id) {
      // Conversation cũ sẽ được sort lại thông qua socket update khi backend sort
      // Không cần làm gì ở đây, socket event conversation:update sẽ tự động update
    }

    // Mark as read conversation mới được select (non-blocking)
    if (id && prevId !== id) {
      const conversation = conversations.find(c => c.id === id)
      // Chỉ mark as read nếu conversation chưa read
      if (conversation && !conversation.isRead) {
        markConversationAsRead(id).catch((error) => {
          console.error("Failed to mark conversation as read:", error)
        })
        // Socket event conversation:update sẽ tự động update conversation và sort lại
      }
    }
  }, [conversations])

  const updateFilters = useCallback((newFilters: Partial<ConversationFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
    setSelectedId(undefined)
  }, [setSelectedId])

  const clearFilters = useCallback(() => {
    setFilters({ tagIds: [], search: "" })
    setSelectedId(undefined)
  }, [setSelectedId])

  // Validate tags when allTags changes
  useEffect(() => {
    if (allTags && allTags.length > 0 && filters.tagIds && filters.tagIds.length > 0) {
      const validKeys = new Set(allTags.map(t => t.globalKey))
      const validTagIds = filters.tagIds.filter(key => validKeys.has(key))
      
      if (validTagIds.length !== filters.tagIds.length) {
        setFilters(prev => ({ ...prev, tagIds: validTagIds }))
      }
    }
  }, [allTags, filters.tagIds])

  // Socket handlers
  useChatMessage(useCallback((msg) => {
    if (msg.direction === "inbound") {
      showToast({
        status: "new_message",
        title: msg.senderName || "Tin nhắn mới",
        content: msg.message,
      })
    }

    queryClient.setQueryData(["facebook-messages", msg.conversationId, 50], (old: any) => {
      if (!old) return old
      const newPages = [...old.pages]
      if (newPages.length > 0) {
        const newestPage = { ...newPages[0] }
        const exists = newestPage.messages.some((m: any) => m.id === msg.id)
        if (!exists) {
          newestPage.messages = [...newestPage.messages, msg]
          newPages[0] = newestPage
        }
      }
      return { ...old, pages: newPages }
    })
  }, [queryClient]))

  useConversationUpdate(useCallback((updated: FacebookConversation) => {
    if (!query.data) return
    
    const exists = conversations.some(c => c.id === updated.id)
    
    if (exists) {
      queryClient.setQueryData(queryKey, (old: InfiniteData<any> | undefined) => {
        if (!old) return old
        return {
          ...old,
          pages: old.pages.map(page => ({
            ...page,
            data: page.data.map((c: FacebookConversation) => {
              if (c.id === updated.id) {
                // Preserve tags from updated conversation nếu có, không thì giữ tags cũ
                // Backend có thể trả về tags trong updated conversation
                return { ...c, ...updated, tags: updated.tags || c.tags }
              }
              return c
            }),
          })),
        }
      })
    } else {
      const matches = doesConversationMatchFilters(updated, filters)
      if (matches) {
        queryClient.invalidateQueries({ queryKey })
      }
    }
  }, [query.data, queryKey, queryClient, filters, conversations]))

  // Helper function để update conversation trong cache
  const updateConversationInCache = useCallback((
    conversationId: number,
    updater: (conv: FacebookConversation) => FacebookConversation | null
  ) => {
    queryClient.setQueryData(queryKey, (old: InfiniteData<any> | undefined) => {
      if (!old) return old
      return {
        ...old,
        pages: old.pages.map(page => ({
          ...page,
          data: page.data.map((c: FacebookConversation) => {
            if (c.id === conversationId) {
              return updater(c) ?? c
            }
            return c
          }),
        })),
      }
    })
  }, [queryKey, queryClient])

  // Handle changes event - dùng switch case để dispatch theo type
  useChanges(useCallback((payload) => {
    if (!query.data) return

    payload.changes.forEach((change: ChangeItem) => {
      if (!change.conversationId) return

      switch (change.type) {
        case "tag":
          if (change.verb === "add" && change.tag) {
            updateConversationInCache(change.conversationId, (c) => {
              const existingTags = c.tags || []
              const tagExists = existingTags.some(t => t.id === change.tag.id)
              if (!tagExists) {
                return { ...c, tags: [...existingTags, change.tag] }
              }
              return c
            })
          } else if (change.verb === "remove" && change.tagId) {
            updateConversationInCache(change.conversationId, (c) => {
              return { ...c, tags: (c.tags || []).filter(t => t.id !== change.tagId) }
            })
          }
          break

        case "user":
          if (change.verb === "assign" && change.user) {
            // Format: change.user = { id, fullName } - consistent với tag object
            updateConversationInCache(change.conversationId, (c) => {
              return { 
                ...c, 
                assignedUserId: change.user.id,
                assignedUser: change.user,
                assignedByUserId: change.assignedByUserId,
              }
            })
          } else if (change.verb === "unassign") {
            updateConversationInCache(change.conversationId, (c) => {
              return { 
                ...c, 
                assignedUserId: undefined,
                assignedByUserId: undefined,
                assignedUser: undefined,
              }
            })
          }
          break

        // Có thể thêm các cases khác ở đây:
        // case "read":
        //   if (change.verb === "mark") {
        //     updateConversationInCache(change.conversationId, (c) => {
        //       return { ...c, isRead: true, unreadCount: 0 }
        //     })
        //   }
        //   break

        // case "status":
        //   if (change.verb === "update" && change.status) {
        //     updateConversationInCache(change.conversationId, (c) => {
        //       return { ...c, status: change.status }
        //     })
        //   }
        //   break

        default:
          // Unknown change type - có thể log warning
          break
      }
    })
  }, [query.data, updateConversationInCache]))

  // Public methods để gọi API - socket sẽ tự động update qua changes event
  const handleAssignTag = useCallback(async (conversationId: number, tagId: number) => {
    try {
      await assignTagApi({ conversationId, tagId })
      // Socket event changes sẽ tự động update conversation với tag mới
    } catch (error: any) {
      console.error("Failed to assign tag:", error)
      throw error
    }
  }, [])

  const handleUnassignTag = useCallback(async (conversationId: number, tagId: number) => {
    try {
      await unassignTagApi(conversationId, tagId)
      // Socket event changes sẽ tự động update conversation (xóa tag)
    } catch (error) {
      console.error("Failed to unassign tag:", error)
      throw error
    }
  }, [])

  const handleAssignUser = useCallback(async (conversationId: number, userId: number) => {
    try {
      await addAssign(conversationId, userId)
      // Socket event conversation:update sẽ tự động update conversation với assignedUser mới
    } catch (error: any) {
      console.error("Failed to assign user:", error)
      throw error
    }
  }, [])

  const handleUnassignUser = useCallback(async (conversationId: number) => {
    try {
      await removeAssign(conversationId)
      // Socket event conversation:update sẽ tự động update conversation (xóa assignedUser)
    } catch (error) {
      console.error("Failed to unassign user:", error)
      throw error
    }
  }, [])

  const selectedConversation = useMemo(
    () => conversations.find(c => c.id === selectedId),
    [conversations, selectedId]
  )

  const handleLoadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      query.fetchNextPage()
    }
  }, [query])

  const handleSync = useCallback(async () => {
    if (!selectedId) return
    try {
      setIsLoading(true)
      const result = await syncFacebookMessages(selectedId)
      if (result) {
        await queryClient.invalidateQueries({
          queryKey: ["facebook-messages", selectedId],
        })
        showToast({
          status: "success",
          type: "SUCCESS",
          title: "Đồng bộ tin nhắn",
          content: "Tin nhắn đã được đồng bộ thành công.",
        })
      }
    } catch (error) {
      console.error("Lỗi sync:", error)
    } finally {
      setIsLoading(false)
    }
  }, [selectedId, queryClient])

  return {
    conversations,
    selectedId,
    selectedConversation,
    allTags,
    filters,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    isLoading,
    queryKey,
    setSelectedId,
    updateFilters,
    handleLoadMore,
    handleSync,
    handleAssignTag,
    handleUnassignTag,
    handleAssignUser,
    handleUnassignUser,
    getSettings,
    clearFilters,
  }
}

function doesConversationMatchFilters(conv: FacebookConversation, filters: ConversationFilters): boolean {
  if (filters.search && filters.search.trim()) {
    const searchLower = filters.search.toLowerCase()
    const matchesSearch =
      conv.userName?.toLowerCase().includes(searchLower) ||
      conv.snippet?.toLowerCase().includes(searchLower) ||
      String(conv.channelId).includes(searchLower)
    if (!matchesSearch) return false
  }

  if (filters.tagIds && filters.tagIds.length > 0) {
    const convTags = new Set((conv.tags || []).map(t => t.globalKey))
    const hasAllTags = filters.tagIds.every(tagId => convTags.has(tagId))
    if (!hasAllTags) return false
  }

  if (filters.unread === true && conv.isRead) return false

  if (filters.hasPhone === true && (!conv.phoneNumbers || conv.phoneNumbers.length === 0)) return false
  if (filters.hasPhone === false && conv.phoneNumbers && conv.phoneNumbers.length > 0) return false

  if (filters.readByMe === true) {
    // TODO: Implement based on seenBy array
  }

  if (filters.fromDate) {
    const lastMsgTime = new Date(conv.lastMessageAt || conv.createdAt || 0).getTime()
    if (lastMsgTime < filters.fromDate.getTime()) return false
  }

  if (filters.toDate) {
    const lastMsgTime = new Date(conv.lastMessageAt || conv.createdAt || 0).getTime()
    if (lastMsgTime > filters.toDate.getTime()) return false
  }

  return true
}
