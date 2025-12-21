"use client"

import type { ConversationsContextValue } from "@/context/ConversationsContext"
import ConversationTimeFilter from "@/components/common/chat/conversation-filter/ConversationTimeFilter"
import ConversationTagsFilter from "@/components/common/chat/conversation-filter/ConversationTagsFilter"
import ConversationAdIdFilter from "@/components/common/chat/conversation-filter/ConversationAdIdFilter"
import ConversationTypeFilter from "@/components/common/chat/conversation-filter/ConversationTypeFilter"
import ConversationQuickFilters from "@/components/common/chat/conversation-filter/ConversationQuickFilters"
import ConversationPhoneFilter from "@/components/common/chat/conversation-filter/ConversationPhoneFilter"
import { useCallback, useContext, useMemo } from "react"
import clsx from "clsx"
import { ConversationsContext } from "@/context/ConversationsContext"

interface ChatHeaderFiltersProps {
  context?: ConversationsContextValue | null
}

function ChatHeaderFiltersContent({ context }: ChatHeaderFiltersProps) {
  // Context phải được truyền vào qua props vì component này render trong header
  // (nằm ngoài ConversationsProvider tree)
  // Gọi tất cả hooks trước (React hooks rules - hooks must be called unconditionally)
  const { allTags = [], filters = {} as any, updateFilters = () => { } } = context || {}

  // Lấy danh sách adIds hiện tại từ filters
  const currentAdIds = useMemo(() => (filters.adIds || []) as string[], [filters.adIds])

  const handleQuickFiltersChange = useCallback(
    (updates: {
      unread?: boolean | undefined
      readByMe?: boolean | undefined
      assignedToMe?: boolean | undefined
    }) => {
      if (!context) return
      updateFilters(updates)
    },
    [context, updateFilters],
  )

  const handlePhoneFilterChange = useCallback(
    (hasPhone?: boolean) => {
      if (!context) return
      updateFilters({ hasPhone })
    },
    [context, updateFilters],
  )

  const handleTimeRangeChange = useCallback(
    (preset: any, from: Date | null, to: Date | null) => {
      if (!context) return
      updateFilters({ timePreset: preset, fromDate: from, toDate: to })
    },
    [context, updateFilters],
  )

  const handleTagsChange = useCallback(
    (tagIds: string[]) => {
      if (!context) return
      updateFilters({ tagIds })
    },
    [context, updateFilters],
  )

  const handleAdIdsChange = useCallback(
    (adIds: string[]) => {
      if (!context) return
      updateFilters({ adIds: adIds.length > 0 ? adIds : undefined })
    },
    [context, updateFilters],
  )

  const handleConversationTypeChange = useCallback(
    (conversationType: "inbox" | "comment" | undefined) => {
      if (!context) return
      updateFilters({ conversationType })
    },
    [context, updateFilters],
  )

  // Early return sau khi đã gọi tất cả hooks
  if (!context) {
    return null
  }

  return (
    <div className="flex items-center gap-2 relative z-[999]">
      {/* Bộ lọc nhanh (gộp unread, readByMe, assignedToMe) */}
      <ConversationQuickFilters
        filters={filters}
        onFilterChange={handleQuickFiltersChange}
      />

      {/* Bộ lọc theo số điện thoại */}
      <ConversationPhoneFilter
        hasPhone={filters.hasPhone}
        onFilterChange={handlePhoneFilterChange}
      />

      {/* Bộ lọc theo Ad ID */}
      <ConversationAdIdFilter
        selectedAdIds={currentAdIds}
        onAdIdsChange={handleAdIdsChange}
      />

      {/* Bộ lọc theo loại hội thoại */}
      <ConversationTypeFilter
        selectedType={filters.conversationType || null}
        onTypeChange={handleConversationTypeChange}
      />

      {/* Bộ lọc theo thời gian */}
      <ConversationTimeFilter
        selectedPreset={filters.timePreset || null}
        selectedFromDate={filters.fromDate || null}
        selectedToDate={filters.toDate || null}
        onTimeRangeChange={handleTimeRangeChange}
      />

      {/* Bộ lọc theo tag */}
      <ConversationTagsFilter
        allTags={allTags}
        selectedTagIds={filters.tagIds || []}
        onTagsChange={handleTagsChange}
      />
    </div>
  )
}

// Wrapper component để kiểm tra context tồn tại
export default function ChatHeaderFilters({ context }: ChatHeaderFiltersProps = {}) {
  // Luôn gọi useContext để hooks được gọi cùng thứ tự mỗi lần render
  const contextValue = useContext(ConversationsContext)

  // Ưu tiên context được truyền vào qua props, nếu không thì dùng context từ React Context
  const finalContext = context || contextValue

  // Nếu không có context (chưa vào trang có ConversationsProvider), không render gì
  if (!finalContext) {
    return null
  }

  return <ChatHeaderFiltersContent context={finalContext} />
}
