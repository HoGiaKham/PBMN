"use client"

import { useCallback, useEffect } from "react"
import { FacebookConversation } from "@/features/facebook/types"

interface UseConversationListProps {
  conversationsData: any // Infinite query pages
  setConversations: (fn: (prev: FacebookConversation[]) => FacebookConversation[]) => void
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  fetchNextPage: () => void
  searchValue?: string // Dùng để detect khi search thay đổi
}

/**
 * Hook quản lý danh sách conversations và infinite scroll
 * 
 * Logic:
 * - Khi search thay đổi: REPLACE toàn bộ data (reset về page 1)
 * - Khi load more (không search): MERGE với prev data (tránh duplicate)
 * - Socket updates: merge vào existing data
 */
export function useConversationList({
  conversationsData,
  setConversations,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  searchValue = "",
}: UseConversationListProps) {
  // Merge/Replace paginated data tùy theo có search hay không
  useEffect(() => {
    const paginated = conversationsData?.pages.flatMap((p: any) => p.data) ?? []

    if (searchValue && searchValue.trim()) {
      // Khi có search: REPLACE toàn bộ data (không merge với prev)
      setConversations(() => {
        // Sort theo thời gian
        return paginated.sort(
          (a: FacebookConversation, b: FacebookConversation) =>
            new Date(b.lastMessageAt || b.createdAt || 0).getTime() -
            new Date(a.lastMessageAt || a.createdAt || 0).getTime(),
        )
      })
    } else {
      // Không có search: MERGE với prev data (giữ socket updates)
      setConversations((prev) => {
        const map = new Map<number, FacebookConversation>()
        prev.forEach((c) => map.set(c.id, c)) // Giữ data từ socket
        paginated.forEach((c: FacebookConversation) => !map.has(c.id) && map.set(c.id, c)) // Thêm mới

        // Sort theo thời gian
        return Array.from(map.values()).sort(
          (a, b) =>
            new Date(b.lastMessageAt || b.createdAt || 0).getTime() -
            new Date(a.lastMessageAt || a.createdAt || 0).getTime(),
        )
      })
    }
  }, [conversationsData?.pages, setConversations, searchValue])

  // Load more handler
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return { handleLoadMore }
}
