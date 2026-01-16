"use client"

import { type TimePreset } from "@/components/common/chat/conversation-filter/types"
import { showToast } from "@/components/common/ToastMessage"
import { useChannelSettingsContext } from "@/context/ChannelSettingsContext"
import { formatLocalDateTime } from "@/lib/server/formatDate"
import {
  type ChangeItem,
  useChanges,
  useChatMessage,
  useConversationUpdate,
} from "@/context/ChatEventContext"
import type { ChannelSettingsDto } from "@/features/channel/types"
import {
  assignTag as assignTagApi,
  type Tag,
  unassignTag as unassignTagApi,
} from "@/features/conversation-tags"
import {
  addAssign,
  markConversationAsRead,
  removeAssign,
  syncMessages,
} from "@/features/conversation/services"
import { type FacebookConversation } from "@/features/conversation/types"
import { useConversationInfiniteQuery } from "@/hooks/queries/useConversationQuery"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

export interface ConversationFilters {
  search?: string
  tagIds?: string[]
  unread?: boolean
  hasPhone?: boolean
  readByMe?: boolean
  fromDate?: Date | null
  toDate?: Date | null
  timePreset?: TimePreset | null
  adIds?: string[]
  conversationType?: "inbox" | "comment"
  assignedToMe?: boolean
}

interface UseConversationsProps {
  id: string
  type: "channel" | "group"
  initialFilters?: Partial<ConversationFilters>
}

interface UseConversationsReturn {
  conversations: FacebookConversation[]
  selectedId: string | undefined
  selectedConversation: FacebookConversation | undefined
  allTags: Tag[]
  filters: ConversationFilters
  isFetchingNextPage: boolean
  hasNextPage: boolean
  isLoading: boolean
  isRefetching: boolean

  setSelectedId: (id: string | undefined) => void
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

/**
 * Sort conversations theo quy tắc backend:
 * 1. isRead ASC (false lên trước true)
 * 2. lastInboundMessageAt DESC (NULLS LAST - nghĩa là null xuống dưới)
 * 3. lastMessageAt DESC
 *
 * ⚠️ QUAN TRỌNG: Hàm này phải được mở rộng khi backend thêm sort options mới
 */
function sortConversations(conversations: FacebookConversation[]): FacebookConversation[] {
  return [...conversations].sort((a, b) => {
    // 1. Sort by isRead: false (unread) comes before true (read)
    if (a.isRead !== b.isRead) {
      return a.isRead ? 1 : -1 // false (-1) comes before true (1)
    }

    // 2. Sort by lastInboundMessageAt DESC (null values treated as lowest)
    const aInbound = a.lastInboundMessageAt ? new Date(a.lastInboundMessageAt).getTime() : 0
    const bInbound = b.lastInboundMessageAt ? new Date(b.lastInboundMessageAt).getTime() : 0
    if (aInbound !== bInbound) {
      return bInbound - aInbound // DESC: larger values first
    }

    // 3. Sort by lastMessageAt DESC (null values treated as lowest)
    const aLastMsg = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
    const bLastMsg = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
    return bLastMsg - aLastMsg // DESC: larger values first
  })
}

/**
 * Compare 2 conversations theo quy tắc sort (giống sortConversations nhưng return -1/0/1)
 * Return: -1 if a < b, 0 if a == b, 1 if a > b
 */
function compareConversations(a: FacebookConversation, b: FacebookConversation): number {
  // 1. Sort by isRead: false (unread) comes before true (read)
  if (a.isRead !== b.isRead) {
    return a.isRead ? 1 : -1
  }

  // 2. Sort by lastInboundMessageAt DESC
  const aInbound = a.lastInboundMessageAt ? new Date(a.lastInboundMessageAt).getTime() : 0
  const bInbound = b.lastInboundMessageAt ? new Date(b.lastInboundMessageAt).getTime() : 0
  if (aInbound !== bInbound) {
    return bInbound - aInbound
  }

  // 3. Sort by lastMessageAt DESC
  const aLastMsg = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
  const bLastMsg = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
  return bLastMsg - aLastMsg
}

/**
 * Tìm vị trí thích hợp để insert conversation vào list đã được sort
 * @param conversation - Conversation cần insert
 * @param sortedList - List đã được sort (không bao gồm conversation cần insert)
 * @returns Index để insert
 */
function findInsertPosition(
  conversation: FacebookConversation,
  sortedList: FacebookConversation[],
): number {
  // Nếu chưa đọc → luôn đưa lên đầu
  if (!conversation.isRead) {
    return 0
  }

  // Nếu list rỗng → insert đầu
  if (sortedList.length === 0) {
    return 0
  }

  // Tìm vị trí phù hợp cho conversation đã đọc
  // Sử dụng binary search hoặc linear search để tìm vị trí
  for (let i = 0; i < sortedList.length; i++) {
    const compareResult = compareConversations(conversation, sortedList[i])
    // Nếu conversation cần insert "lớn hơn" conversation ở vị trí i
    // (theo quy tắc sort: lớn hơn nghĩa là nên ở trước)
    if (compareResult < 0) {
      return i
    }
  }

  // Nếu không tìm thấy vị trí phù hợp → insert cuối
  return sortedList.length
}

export function useConversations({
  id,
  type,
  initialFilters = {},
}: UseConversationsProps): UseConversationsReturn {
  const queryClient = useQueryClient()
  const { allTags, getSettings } = useChannelSettingsContext()
  const [filters, setFilters] = useState<ConversationFilters>(() => ({
    tagIds: [],
    search: "",
    ...initialFilters,
  }))
  const [selectedId, setSelectedIdState] = useState<string | undefined>(undefined)
  // Lưu selectedConversation riêng để không bị clear khi search/filter
  const [selectedConversationState, setSelectedConversationState] = useState<
    FacebookConversation | undefined
  >(undefined)
  const [isLoading, setIsLoading] = useState(false)
  const prevSelectedIdRef = useRef<string | undefined>(undefined)

  const queryParams = useMemo(() => {
    const baseParams = {
      search: filters.search,
      tagIds: filters.tagIds && filters.tagIds.length > 0 ? filters.tagIds : undefined,
      unread: filters.unread,
      hasPhone: filters.hasPhone,
      readByMe: filters.readByMe,
      fromDate: filters.fromDate ? formatLocalDateTime(filters.fromDate) : undefined, // Format local date (no Z)
      toDate: filters.toDate ? formatLocalDateTime(filters.toDate) : undefined, // Format local date (no Z)
      adIds: filters.adIds && filters.adIds.length > 0 ? filters.adIds : undefined,
      conversationType: filters.conversationType,
      assignedToMe: filters.assignedToMe,
      limit: 50,
      page: 1,
    }

    return {
      ...baseParams,
      id,
      type,
    }
  }, [filters, id, type])

  const serializedQueryParams = useMemo(() => JSON.stringify(queryParams), [queryParams])
  const prevSerializedQueryParamsRef = useRef<string>(serializedQueryParams)
  const [isRefetching, setIsRefetching] = useState(false)

  // Dùng chung một hook cho cả single và group mode
  const query = useConversationInfiniteQuery(queryParams)

  // State riêng để quản lý conversations (không phụ thuộc query cache)
  const [conversationsState, setConversationsState] = useState<FacebookConversation[]>([])

  // Ref để track pages đã được xử lý (dùng để chỉ xử lý page mới)
  const processedPagesRef = useRef<Set<number>>(new Set())

  // Sync data từ query vào state với upsert (không trùng id)
  // Reset state và processed pages khi filters thay đổi thực sự
  useEffect(() => {
    const prevSerialized = prevSerializedQueryParamsRef.current
    if (prevSerialized === serializedQueryParams) {
      return
    }

    prevSerializedQueryParamsRef.current = serializedQueryParams
    setConversationsState([])
    processedPagesRef.current.clear()
    // Khi query param thay đổi, set isRefetching = true để hiển thị skeleton
    setIsRefetching(true)
  }, [serializedQueryParams])

  // Track khi query fetch xong để tắt skeleton
  useEffect(() => {
    // Nếu query không còn fetch và không phải đang fetchNextPage, tắt skeleton
    if (!query.isFetching && !query.isFetchingNextPage) {
      setIsRefetching(false)
    }
  }, [query.isFetching, query.isFetchingNextPage])

  // Clear selectedId CHỈ KHI đổi channel (id hoặc type thay đổi)
  // KHÔNG clear trong bất kỳ trường hợp nào khác (search, filter, conversation không còn trong list)
  useEffect(() => {
    setSelectedIdState(undefined)
    setSelectedConversationState(undefined)
    prevSelectedIdRef.current = undefined
  }, [id, type])

  // Chỉ xử lý page mới vừa được load (không xử lý lại các page cũ)
  useEffect(() => {
    if (!query.data || query.data.pages.length === 0) return

    const newPages = query.data.pages
    const processedPages = processedPagesRef.current

    // Tìm page mới chưa được xử lý
    newPages.forEach((page, index) => {
      const pageNumber = page.page || index + 1

      if (!processedPages.has(pageNumber) && page.data && page.data.length > 0) {
        // Xử lý page mới: upsert vào state
        setConversationsState((prev) => {
          const existingMap = new Map(prev.map((c) => [c.id, c]))

          // Upsert conversations từ page mới
          page.data.forEach((conv: FacebookConversation) => {
            existingMap.set(conv.id, conv)
          })

          return Array.from(existingMap.values())
        })

        // Đánh dấu page đã được xử lý
        processedPages.add(pageNumber)
      }
    })
  }, [query.data])

  // ⚠️ QUAN TRỌNG: Không sort conversations trong useMemo
  // Sort chỉ được thực hiện khi:
  // 1. Chuyển conversation khác (trong setSelectedId)
  // 2. Nhận socket update cho conversation không được select (trong useConversationUpdate)
  // 3. Thêm conversation mới từ socket
  // Điều này đảm bảo conversation đang select không bị sort ngay khi mark as read
  const conversations = conversationsState

  // Wrapper setSelectedId để mark as read khi select conversation
  const setSelectedId = useCallback(
    (id: string | undefined, metadata?: any) => {
      const prevId = prevSelectedIdRef.current

      // Update state ngay lập tức để không block UI
      setSelectedIdState(id)

      // Mark as read conversation được select (ngay lập tức - optimistic update)
      // ⚠️ QUAN TRỌNG: Update conversation nhưng KHÔNG SORT ngay
      // Chỉ update fields: isRead = true, unreadCount = 0, metadata (nếu có)
      // Sort sẽ được thực hiện khi chuyển sang conversation khác
      if (id) {
        // Check conversation trước khi update state
        const conversation = conversationsState.find((c) => c.id === id)

        // Update state ngay lập tức
        // CHỈ UPDATE, KHÔNG SORT
        if (conversation) {
          const updatedConversation = {
            ...conversation,
            isRead: true,
            unreadCount: 0,
            ...(metadata || {}),
          }

          // Lưu conversation vào selectedConversationState để không bị mất khi search/filter
          setSelectedConversationState(updatedConversation)

          setConversationsState((prev) =>
            prev.map((c) => {
              if (c.id === id) {
                // Update ngay lập tức: isRead = true, unreadCount = 0
                // Nếu có metadata thì merge vào conversation (spread trực tiếp vì metadata chứa các field của conversation như profilePictureUrl)
                // Giữ nguyên vị trí trong list (không sort)
                return updatedConversation
              }
              return c
            }),
          )

          // Call API để backend update (socket sẽ confirm sau)
          // Chỉ call API nếu conversation chưa read (tránh call nhiều lần)
          if (!conversation.isRead) {
            markConversationAsRead(id).catch((error) => {
              console.error("Failed to mark conversation as read:", error)
            })
          }
        } else {
          // Nếu conversation không có trong list (có thể do search/filter)
          // Nhưng vẫn có selectedId → giữ nguyên selectedConversationState hiện tại
          // Hoặc nếu có metadata thì update selectedConversationState
          if (metadata) {
            setSelectedConversationState((prev) => (prev ? { ...prev, ...metadata } : undefined))
          }
        }
      } else {
        // Clear selectedConversationState khi clear selectedId
        setSelectedConversationState(undefined)
      }

      // Nếu có conversation cũ và chuyển sang conversation khác
      // Sort lại list nhưng GIỮ conversation đang select ở vị trí hiện tại
      // ⚠️ QUAN TRỌNG: Conversation đang select KHÔNG BAO GIỜ bị sort
      if (prevId && prevId !== id) {
        setConversationsState((prev) => {
          // Tách conversation đang select ra
          const selectedConv = prev.find((c) => c.id === id)
          const otherConvs = prev.filter((c) => c.id !== id)

          if (!selectedConv) {
            // Nếu không tìm thấy conversation đang select → sort toàn bộ
            return sortConversations(prev)
          }

          // Sort các conversation khác
          const sortedOthers = sortConversations(otherConvs)

          // Tìm vị trí để insert conversation đang select
          // Giữ nguyên vị trí hiện tại của nó (không sort)
          const selectedIndex = prev.findIndex((c) => c.id === id)
          const newList = [...sortedOthers]
          newList.splice(selectedIndex, 0, selectedConv)

          return newList
        })
      }

      // Update prevSelectedIdRef sau khi xử lý xong
      prevSelectedIdRef.current = id
    },
    [conversationsState],
  )

  const updateFilters = useCallback((newFilters: Partial<ConversationFilters>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
    // Giữ nguyên selectedId khi filter/search - không clear
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({ tagIds: [], search: "" })
    // Giữ nguyên selectedId khi clear filters - không clear
  }, [])

  // Validate tags when allTags changes
  useEffect(() => {
    if (allTags && allTags.length > 0 && filters.tagIds && filters.tagIds.length > 0) {
      const validKeys = new Set(allTags.map((t) => t.globalKey))
      const validTagIds = filters.tagIds.filter((key) => validKeys.has(key))

      if (validTagIds.length !== filters.tagIds.length) {
        setFilters((prev) => ({ ...prev, tagIds: validTagIds }))
      }
    }
  }, [allTags, filters.tagIds])

  // Socket handlers
  useChatMessage(
    useCallback(
      (msg) => {
        if (msg.direction === "inbound") {
          showToast({
            status: "new_message",
            title: msg.senderName || "Tin nhắn mới",
            content: msg.message,
          })
        }

        // Update messages cache (vẫn dùng queryClient cho messages)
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
      },
      [queryClient],
    ),
  )

  useConversationUpdate(
    useCallback(
      (updated: FacebookConversation) => {
        // Upsert conversation vào state (update nếu đã có, thêm mới nếu chưa có)
        // ⚠️ QUAN TRỌNG: Không sort lại nếu là conversation đang được select
        // Với conversation update: chỉ move conversation đó đến vị trí đúng, không sort toàn bộ
        setConversationsState((prev) => {
          const exists = prev.some((c) => c.id === updated.id)
          const isSelected = selectedId === updated.id

          if (exists) {
            // Conversation đã tồn tại
            // Nếu là conversation đang select → chỉ update field, KHÔNG sort, KHÔNG move
            if (isSelected) {
              const updatedConv = {
                ...prev.find((c) => c.id === updated.id)!,
                ...updated,
                tags: updated.tags || prev.find((c) => c.id === updated.id)?.tags,
              }
              // Update selectedConversationState để giữ nguyên khi search/filter
              setSelectedConversationState(updatedConv)

              return prev.map((c) => {
                if (c.id === updated.id) {
                  return updatedConv
                }
                return c
              })
            } else {
              // Conversation không được select → update và move đến vị trí đúng
              // Tách conversation đang select ra (nếu có) để không bị ảnh hưởng
              const selectedConv = prev.find((c) => c.id === selectedId)
              const selectedIndex =
                selectedId && selectedConv ? prev.findIndex((c) => c.id === selectedId) : -1

              // Update conversation
              const updatedList = prev.map((c) => {
                if (c.id === updated.id) {
                  return { ...c, ...updated, tags: updated.tags || c.tags }
                }
                return c
              })

              // Tách conversation đang select và conversation vừa update ra
              const otherConvs = updatedList.filter(
                (c) => c.id !== selectedId && c.id !== updated.id,
              )

              // Tìm vị trí thích hợp cho conversation vừa update (trong danh sách không có conversation đang select)
              const insertPosition = findInsertPosition(updated, otherConvs)

              // Insert conversation vào vị trí đúng
              const newList = [...otherConvs]
              newList.splice(insertPosition, 0, updated)

              // Insert conversation đang select vào vị trí cũ (nếu có)
              // Phải điều chỉnh index nếu insertPosition < selectedIndex (conversation update được insert trước conversation đang select)
              if (selectedId && selectedConv && selectedIndex >= 0) {
                const adjustedIndex =
                  insertPosition <= selectedIndex ? selectedIndex + 1 : selectedIndex
                newList.splice(adjustedIndex, 0, selectedConv)
              }

              return newList
            }
          } else {
            // Conversation mới: check filters và thêm nếu match
            const matches = doesConversationMatchFilters(updated, filters)
            if (!matches) {
              return prev
            }

            // Conversation mới chưa có trong list
            // Tách conversation đang select ra (nếu có) để không bị ảnh hưởng
            const selectedConv = prev.find((c) => c.id === selectedId)
            const selectedIndex =
              selectedId && selectedConv ? prev.findIndex((c) => c.id === selectedId) : -1
            const otherConvs =
              selectedId && selectedConv ? prev.filter((c) => c.id !== selectedId) : prev

            // Tìm vị trí thích hợp cho conversation mới
            // Nếu chưa đọc → đưa lên đầu
            // Nếu đã đọc → tìm vị trí theo quy tắc sort
            const insertPosition = findInsertPosition(updated, otherConvs)

            // Insert conversation mới vào vị trí đúng
            const newList = [...otherConvs]
            newList.splice(insertPosition, 0, updated)

            // Insert conversation đang select vào vị trí cũ (nếu có)
            // Phải điều chỉnh index nếu insertPosition < selectedIndex (conversation mới được insert trước conversation đang select)
            if (selectedId && selectedConv && selectedIndex >= 0) {
              const adjustedIndex =
                insertPosition <= selectedIndex ? selectedIndex + 1 : selectedIndex
              newList.splice(adjustedIndex, 0, selectedConv)
            }

            return newList
          }
        })
      },
      [filters, selectedId],
    ),
  )

  // Helper function để update conversation trong state
  const updateConversationInState = useCallback(
    (
      conversationId: string,
      updater: (conv: FacebookConversation) => FacebookConversation | null,
    ) => {
      setConversationsState((prev) =>
        prev.map((c) => {
          if (c.id === conversationId) {
            return updater(c) ?? c
          }
          return c
        }),
      )
    },
    [],
  )

  // Handle changes event - dùng switch case để dispatch theo type
  useChanges(
    useCallback(
      (payload) => {
        payload.changes.forEach((change: ChangeItem) => {
          if (!change.conversationId) return

          switch (change.type) {
            case "tag":
              if (change.verb === "add" && change.tag) {
                const tagId = String(change.tag.id)
                updateConversationInState(change.conversationId, (c) => {
                  const existingTags = c.tags || []
                  const tagExists = existingTags.some((t) => String(t.id) === tagId)
                  if (!tagExists) {
                    const normalizedTag: Tag = {
                      ...change.tag,
                      id: tagId,
                      channelId: change.tag.channelId
                        ? String(change.tag.channelId)
                        : String(c.channelId),
                      createdBy: change.tag.createdBy ? String(change.tag.createdBy) : undefined,
                      creator: change.tag.creator
                        ? {
                            ...change.tag.creator,
                            id: String(change.tag.creator.id),
                          }
                        : change.tag.creator,
                    }
                    return { ...c, tags: [...existingTags, normalizedTag] }
                  }
                  return c
                })
              } else if (change.verb === "remove" && change.tagId) {
                const tagId = String(change.tagId)
                updateConversationInState(change.conversationId, (c) => {
                  return {
                    ...c,
                    tags: (c.tags || []).filter((t) => String(t.id) !== tagId),
                  }
                })
              }
              break

            case "user":
              if (change.verb === "assign" && change.user) {
                updateConversationInState(change.conversationId, (c) => {
                  return {
                    ...c,
                    assignedUserId: change.user.id,
                    assignedUser: change.user,
                    assignedByUserId: change.assignedByUserId,
                  }
                })
              } else if (change.verb === "unassign") {
                updateConversationInState(change.conversationId, (c) => {
                  return {
                    ...c,
                    assignedUserId: undefined,
                    assignedByUserId: undefined,
                    assignedUser: undefined,
                  }
                })
              }
              break

            default:
              break
          }
        })
      },
      [updateConversationInState],
    ),
  )

  // Public methods để gọi API - socket sẽ tự động update qua changes event
  const handleAssignTag = useCallback(async (conversationId: string, tagId: string) => {
    try {
      await assignTagApi({ conversationId, tagId })
      // Socket event changes sẽ tự động update conversation với tag mới
    } catch (error: any) {
      console.error("Failed to assign tag:", error)
      throw error
    }
  }, [])

  const handleUnassignTag = useCallback(async (conversationId: string, tagId: string) => {
    try {
      await unassignTagApi(conversationId, tagId)
      // Socket event changes sẽ tự động update conversation (xóa tag)
    } catch (error) {
      console.error("Failed to unassign tag:", error)
      throw error
    }
  }, [])

  const handleAssignUser = useCallback(async (conversationId: string, userId: string) => {
    try {
      await addAssign(conversationId, userId)
      // Socket event conversation:update sẽ tự động update conversation với assignedUser mới
    } catch (error: any) {
      console.error("Failed to assign user:", error)
      throw error
    }
  }, [])

  const handleUnassignUser = useCallback(async (conversationId: string) => {
    try {
      await removeAssign(conversationId)
      // Socket event conversation:update sẽ tự động update conversation (xóa assignedUser)
    } catch (error) {
      console.error("Failed to unassign user:", error)
      throw error
    }
  }, [])

  // Sync selectedConversationState với conversations khi conversation được update
  useEffect(() => {
    if (!selectedId) return

    // Nếu selectedConversationState không khớp với selectedId, tìm trong conversations
    if (!selectedConversationState || selectedConversationState.id !== selectedId) {
      const found = conversations.find((c) => c.id === selectedId)
      if (found) {
        setSelectedConversationState(found)
      }
    } else {
      // Nếu đã có selectedConversationState, cập nhật nó từ conversations nếu có update
      const found = conversations.find((c) => c.id === selectedId)
      if (found && found !== selectedConversationState) {
        setSelectedConversationState(found)
      }
    }
  }, [selectedId, conversations, selectedConversationState])

  // Ưu tiên selectedConversationState (không bị clear khi search/filter)
  // Nếu không có thì tìm trong conversations
  const selectedConversation = useMemo(() => {
    if (!selectedId) return undefined

    // Ưu tiên selectedConversationState trước (giữ nguyên khi search/filter)
    if (selectedConversationState && selectedConversationState.id === selectedId) {
      return selectedConversationState
    }

    // Nếu không có trong state, tìm trong conversations
    return conversations.find((c) => c.id === selectedId) || selectedConversationState
  }, [selectedId, selectedConversationState, conversations])

  const handleLoadMore = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      query.fetchNextPage()
    }
  }, [query])

  const handleSync = useCallback(async () => {
    if (!selectedId) return
    try {
      setIsLoading(true)
      const result = await syncMessages(selectedId)
      if (result) {
        queryClient.invalidateQueries({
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

  // Hàm để update conversation trong state (dùng cho các action như mark as unread)
  const updateConversation = useCallback(
    (conversationId: string, updates: Partial<FacebookConversation>) => {
      setConversationsState((prev) => {
        const isSelected = selectedId === conversationId
        const exists = prev.some((c) => c.id === conversationId)

        if (!exists) {
          return prev
        }

        // Update conversation
        const updated = prev.find((c) => c.id === conversationId)!
        const updatedConv = { ...updated, ...updates }

        // Nếu là conversation đang select → chỉ update field, KHÔNG sort
        if (isSelected) {
          return prev.map((c) => {
            if (c.id === conversationId) {
              return updatedConv
            }
            return c
          })
        }

        // Nếu không phải conversation đang select → update và sort lại
        // Tách conversation đang select ra (nếu có) để không bị ảnh hưởng
        const selectedConv = prev.find((c) => c.id === selectedId)
        const selectedIndex =
          selectedId && selectedConv ? prev.findIndex((c) => c.id === selectedId) : -1

        // Update conversation
        const updatedList = prev.map((c) => {
          if (c.id === conversationId) {
            return updatedConv
          }
          return c
        })

        // Tách conversation đang select và conversation vừa update ra
        const otherConvs = updatedList.filter((c) => c.id !== selectedId && c.id !== conversationId)

        // Tìm vị trí thích hợp cho conversation vừa update
        const insertPosition = findInsertPosition(updatedConv, otherConvs)

        // Insert conversation vào vị trí đúng
        const newList = [...otherConvs]
        newList.splice(insertPosition, 0, updatedConv)

        // Insert conversation đang select vào vị trí cũ (nếu có)
        if (selectedId && selectedConv && selectedIndex >= 0) {
          const adjustedIndex = insertPosition <= selectedIndex ? selectedIndex + 1 : selectedIndex
          newList.splice(adjustedIndex, 0, selectedConv)
        }

        return newList
      })
    },
    [selectedId],
  )

  return {
    conversations,
    selectedId,
    selectedConversation,
    allTags,
    filters,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    isLoading,
    isRefetching,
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
    updateConversation,
  }
}

function doesConversationMatchFilters(
  conv: FacebookConversation,
  filters: ConversationFilters,
): boolean {
  if (filters.search && filters.search.trim()) {
    const searchLower = filters.search.toLowerCase()
    const matchesSearch =
      conv.userName?.toLowerCase().includes(searchLower) ||
      conv.snippet?.toLowerCase().includes(searchLower) ||
      String(conv.channelId).includes(searchLower)
    if (!matchesSearch) return false
  }

  if (filters.tagIds && filters.tagIds.length > 0) {
    const convTags = new Set((conv.tags || []).map((t) => t.globalKey))
    const hasAllTags = filters.tagIds.every((tagId) => convTags.has(tagId))
    if (!hasAllTags) return false
  }

  if (filters.unread === true && conv.isRead) return false

  if (filters.hasPhone !== undefined) {
    const normalizedPhones = flattenPhoneNumberVariants(conv.phoneNumbers)
    if (filters.hasPhone === true && normalizedPhones.length === 0) return false
    if (filters.hasPhone === false && normalizedPhones.length > 0) return false
  }

  if (filters.readByMe === true) {
    // TODO: Implement based on seenBy array
  }

  if (filters.fromDate) {
    const lastMsgDate = new Date(conv.lastMessageAt || conv.createdAt || 0)
    // Normalize về start of day (00:00:00) để chỉ so sánh ngày tháng năm
    const lastMsgDateOnly = new Date(
      lastMsgDate.getFullYear(),
      lastMsgDate.getMonth(),
      lastMsgDate.getDate(),
    )
    const fromDateOnly = new Date(
      filters.fromDate.getFullYear(),
      filters.fromDate.getMonth(),
      filters.fromDate.getDate(),
    )
    if (lastMsgDateOnly.getTime() < fromDateOnly.getTime()) return false
  }

  if (filters.toDate) {
    const lastMsgDate = new Date(conv.lastMessageAt || conv.createdAt || 0)
    // Normalize về start of day (00:00:00) để chỉ so sánh ngày tháng năm
    const lastMsgDateOnly = new Date(
      lastMsgDate.getFullYear(),
      lastMsgDate.getMonth(),
      lastMsgDate.getDate(),
    )
    const toDateOnly = new Date(
      filters.toDate.getFullYear(),
      filters.toDate.getMonth(),
      filters.toDate.getDate(),
    )
    if (lastMsgDateOnly.getTime() > toDateOnly.getTime()) return false
  }

  if (filters.conversationType && conv.conversationType !== filters.conversationType) {
    return false
  }

  return true
}
