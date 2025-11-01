"use client"

import { ConversationListItem } from "@/components/common/chat/conversation-sidebar/ConversationListItem"
import { Channel } from "@/features/channel/types"
import { memo, useCallback, useEffect, useRef } from "react"
import { useConversationsContext } from "@/context/ConversationsContext"

interface ConversationListProps {
  onSelect: (id: number, metadata: any) => void
  channelMetadata?: Record<number, Channel>
}

export const ConversationList = memo(function ConversationList({
  onSelect,
  channelMetadata,
}: ConversationListProps) {
  const {
    conversations,
    selectedId,
    isFetchingNextPage,
    hasNextPage,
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

    const observer = new IntersectionObserver(async (entries) => {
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
    }, {
      root: listElement,
      threshold: 0.1,
    })

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, handleLoadMore])

  const handleConversationSelect = useCallback((id: number, metadata: any) => {
    setSelectedId(id)
    onSelect(id, metadata)
  }, [setSelectedId, onSelect])

  return (
    <div
      ref={listRef}
      className="custom-scrollbar flex-1 overflow-y-scroll overflow-x-visible w-full"
    >
      <div className="min-h-full border-r border-line">
        {conversations?.map((conv) => {
          const channel = conv.channelId ? channelMetadata?.[conv.channelId] : undefined
          const accessToken = channel?.accountChannels?.[0]?.accessToken

          return (
            <ConversationListItem
              key={conv.id}
              conversation={conv}
              isSelected={conv.id === selectedId}
              onSelect={handleConversationSelect}
              accessToken={accessToken}
            />
          )
        })}

        {/* Load more skeleton */}
        {isFetchingNextPage && (
          <div className="space-y-2 p-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="py-3 px-2 border-b border-line flex items-start gap-3 animate-pulse"
              >
                <div className="w-11 h-11 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sentinel element cho infinite scroll */}
        {hasNextPage && <div ref={sentinelRef} className="h-2" />}
      </div>
    </div>
  )
})

