"use client"

import {
  ConversationListItem,
  ConversationListItemSkeleton,
} from "@/components/common/chat/conversation-sidebar/ConversationListItem"
import type { Channel } from "@/features/channel/types"
import { memo, useCallback, useEffect, useRef, useMemo } from "react"
import { useConversationsContext } from "@/context/ConversationsContext"

interface ConversationListProps {
  channelMetadata?: Record<string, Channel>
}

export const ConversationList = memo(function ConversationList({
  channelMetadata,
}: ConversationListProps) {
  const {
    conversations,
    selectedId,
    isFetchingNextPage,
    hasNextPage,
    isRefetching,
    handleLoadMore,
    setSelectedId,
  } = useConversationsContext()

  const listRef = useRef<HTMLDivElement | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const loadingRef = useRef(false)

  // Intersection Observer để load more khi scroll
  useEffect(() => {
    const listElement = listRef.current
    const sentinel = sentinelRef.current
    if (!listElement || !sentinel) return

    const observer = new IntersectionObserver(
      async (entries) => {
        const entry = entries[0]
        if (entry.isIntersecting && hasNextPage && !loadingRef.current && handleLoadMore) {
          loadingRef.current = true

          const prevScrollHeight = listElement.scrollHeight
          await handleLoadMore()

          requestAnimationFrame(() => {
            const newScrollHeight = listElement.scrollHeight
            listElement.scrollTop += newScrollHeight - prevScrollHeight
          })

          setTimeout(() => {
            loadingRef.current = false
          }, 300)
        }
      },
      {
        root: listElement,
        threshold: 0.1,
      },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, handleLoadMore])

  // Memo hóa callback để tránh re-render không cần thiết
  const handleConversationSelect = useCallback(
    (id: string, metadata: any) => {
      setSelectedId(id, metadata)
    },
    [setSelectedId],
  )

  // Memo hóa map của conversations với accessToken để tránh re-render
  const conversationItemsData = useMemo(() => {
    if (!conversations) return []
    return conversations.map((conv) => {
      const channel = conv.channelId ? channelMetadata?.[conv.channelId] : undefined
      const accessToken = channel?.accountChannels?.[0]?.accessToken
      return { conv, accessToken }
    })
  }, [conversations, channelMetadata])

  return (
    <div
      ref={listRef}
      className="custom-scrollbar flex-1 overflow-y-scroll overflow-x-visible w-full"
    >
      <div className="min-h-full border-r border-line">
        {/* Skeleton khi query param thay đổi (search/filter) */}
        {isRefetching && (
          <div className="space-y-2 p-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <ConversationListItemSkeleton key={i} />
            ))}
          </div>
        )}

        {!isRefetching &&
          conversationItemsData.map(({ conv, accessToken }) => (
            <ConversationListItem
              key={conv.id}
              conversation={conv}
              isSelected={conv.id === selectedId}
              onSelect={handleConversationSelect}
              accessToken={accessToken}
            />
          ))}

        {/* Load more skeleton */}
        {isFetchingNextPage && (
          <div className="space-y-2 p-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <ConversationListItemSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Sentinel element cho infinite scroll */}
        {hasNextPage && <div ref={sentinelRef} className="h-2" />}
      </div>
    </div>
  )
}, (prevProps, nextProps) => {
  // Chỉ re-render khi channelMetadata thay đổi
  // conversations và các state khác được quản lý bởi context, không cần so sánh ở đây
  return prevProps.channelMetadata === nextProps.channelMetadata
})
