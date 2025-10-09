"use client"

import { useCallback, useEffect } from "react"
import { FacebookConversation } from "@/features/facebook/types"

interface UseConversationListProps {
  conversationsData: any // Infinite query pages
  setConversations: (fn: (prev: FacebookConversation[]) => FacebookConversation[]) => void
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  fetchNextPage: () => void
}

// Hook quản lý list conversations và infinite scroll
export function useConversationList({
  conversationsData,
  setConversations,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: UseConversationListProps) {
  // Merge paginated data với existing (tránh duplicate)
  useEffect(() => {
    const paginated = conversationsData?.pages.flatMap((p: any) => p.data) ?? []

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
  }, [conversationsData?.pages, setConversations])

  // Load more handler
  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return { handleLoadMore }
}
