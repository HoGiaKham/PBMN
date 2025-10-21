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
 * useConversationList
 * 
 * Hook quản lý danh sách conversations với infinite scroll pagination.
 * 
 * Chức năng:
 * 1. Merge/Replace dữ liệu từ React Query infinite pages vào state
 * 2. Xử lý logic khác nhau khi có search vs không có search
 * 3. Tự động sort conversations theo thời gian
 * 4. Cung cấp handler cho infinite scroll
 * 
 * Logic quan trọng:
 * - Khi có search/filter: REPLACE toàn bộ data (reset về page 1)
 * - Khi load more (không search): MERGE với prev data (giữ socket updates, tránh duplicate)
 * - Socket updates được giữ lại trong prev data
 * 
 * Cách dùng:
 * ```tsx
 * const { handleLoadMore } = useConversationList({
 *   conversationsData,     // Data từ useInfiniteQuery
 *   setConversations,      // Hàm set state conversations
 *   hasNextPage,           // Boolean có page tiếp theo không
 *   isFetchingNextPage,    // Boolean đang fetch page tiếp không
 *   fetchNextPage,         // Hàm fetch page tiếp theo
 *   searchValue,           // Giá trị search (để detect thay đổi)
 * })
 * ```
 * 
 * @returns { handleLoadMore } - Handler để gọi khi scroll đến cuối list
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
