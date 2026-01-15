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

export const ConversationList = memo(
  function ConversationList({ channelMetadata }: ConversationListProps) {
    const {
      conversations,
      selectedId,
      isFetchingNextPage,
      hasNextPage,
      isRefetching,
      handleLoadMore,
      setSelectedId,
      filters,
    } = useConversationsContext()

    const listRef = useRef<HTMLDivElement | null>(null)
    const sentinelRef = useRef<HTMLDivElement | null>(null)
    const loadingRef = useRef(false)

    // Serialize filters để theo dõi sự thay đổi (loại bỏ Date objects vì JSON.stringify không handle tốt)
    const filtersString = useMemo(() => {
      try {
        const normalized = { ...filters }
        // Convert Date objects to ISO strings for comparison
        if (normalized.fromDate instanceof Date) {
          normalized.fromDate = normalized.fromDate.toISOString() as any
        }
        if (normalized.toDate instanceof Date) {
          normalized.toDate = normalized.toDate.toISOString() as any
        }
        return JSON.stringify(normalized)
      } catch {
        return JSON.stringify(filters)
      }
    }, [filters])

    // Reset scroll về đầu ngay khi filters thay đổi (trước khi refetch)
    useEffect(() => {
      if (listRef.current) {
        // Scroll lên đầu ngay lập tức
        listRef.current.scrollTop = 0
      }
    }, [filtersString])

    // Đảm bảo scroll ở đầu sau khi refetch xong
    useEffect(() => {
      if (!isRefetching && listRef.current) {
        requestAnimationFrame(() => {
          if (listRef.current) {
            listRef.current.scrollTop = 0
          }
        })
      }
    }, [isRefetching])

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
        className="custom-scrollbar flex-1 overflow-y-scroll overflow-x-visible w-full min-h-0"
      >
        <div className="min-h-full lg:border-r border-line">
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
  },
  (prevProps, nextProps) => {
    // Chỉ re-render khi channelMetadata thay đổi
    // conversations và các state khác được quản lý bởi context, không cần so sánh ở đây
    return prevProps.channelMetadata === nextProps.channelMetadata
  },
)
