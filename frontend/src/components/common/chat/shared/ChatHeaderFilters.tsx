"use client"

import { ConversationsContextValue } from "@/context/ConversationsContext"
import ConversationTimeFilter from "@/components/common/chat/conversation-time-filter/ConversationTimeFilter"
import ConversationTagsFilter from "@/components/common/chat/conversation-tag/ConversationTagsFilter"
import { useCallback, useContext, useState, useRef, useEffect } from "react"
import { GoUnread } from "react-icons/go"
import { LuPhone, LuPhoneMissed, LuView, LuMegaphone } from "react-icons/lu"
import clsx from "clsx"
import { ConversationsContext } from "@/context/ConversationsContext"

interface ChatHeaderFiltersProps {
  context?: ConversationsContextValue | null
}

function ChatHeaderFiltersContent({ context }: ChatHeaderFiltersProps) {
  // Context phải được truyền vào qua props vì component này render trong header
  // (nằm ngoài ConversationsProvider tree)
  // Gọi tất cả hooks trước (React hooks rules - hooks must be called unconditionally)
  const { allTags = [], filters = {} as any, updateFilters = () => {} } = context || {}
  const [isAdIdDropdownOpen, setIsAdIdDropdownOpen] = useState(false)
  const [adIdInput, setAdIdInput] = useState(filters.adId || "")
  const adIdDropdownRef = useRef<HTMLDivElement>(null)

  const handleFilterUnread = useCallback(() => {
    if (!context) return
    updateFilters({ unread: filters.unread ? undefined : true })
  }, [context, filters?.unread, updateFilters])

  const handleFilterHasPhone = useCallback(() => {
    if (!context) return
    updateFilters({ hasPhone: filters.hasPhone === true ? undefined : true })
  }, [context, filters?.hasPhone, updateFilters])

  const handleFilterNoPhone = useCallback(() => {
    if (!context) return
    updateFilters({ hasPhone: filters.hasPhone === false ? undefined : false })
  }, [context, filters?.hasPhone, updateFilters])

  const handleFilterReadByMe = useCallback(() => {
    if (!context) return
    updateFilters({ readByMe: filters.readByMe ? undefined : true })
  }, [context, filters?.readByMe, updateFilters])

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

  const handleAdIdSubmit = useCallback(() => {
    if (!context) return
    const trimmedAdId = adIdInput.trim()
    updateFilters({ adId: trimmedAdId || undefined })
    setIsAdIdDropdownOpen(false)
  }, [context, adIdInput, updateFilters])

  const handleAdIdClear = useCallback(() => {
    if (!context) return
    setAdIdInput("")
    updateFilters({ adId: undefined })
    setIsAdIdDropdownOpen(false)
  }, [context, updateFilters])

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        adIdDropdownRef.current &&
        !adIdDropdownRef.current.contains(event.target as Node)
      ) {
        setIsAdIdDropdownOpen(false)
      }
    }

    if (isAdIdDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isAdIdDropdownOpen])

  // Sync input với filter khi filter thay đổi từ bên ngoài
  useEffect(() => {
    setAdIdInput(filters.adId || "")
  }, [filters.adId])

  // Early return sau khi đã gọi tất cả hooks
  if (!context) {
    return null
  }

  return (
    <div className="flex items-center gap-2">
      {/* Nút tin nhắn chưa đọc */}
      <div className="relative group">
        <button
          onClick={handleFilterUnread}
          className={clsx(
            "w-[38px] h-[38px] border rounded-df flex items-center justify-center transition-colors",
            filters.unread
              ? "bg-blue-100 text-blue-900 border-blue-200 hover:bg-blue-200"
              : "bg-white text-slate-700 border-line hover:bg-slate-50",
          )}
          title={filters.unread ? "Hiển thị tất cả" : "Chỉ hiện chưa đọc"}
        >
          <GoUnread className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Nút hội thoại có phone */}
      <div className="relative group">
        <button
          onClick={handleFilterHasPhone}
          className={clsx(
            "w-[38px] h-[38px] border rounded-df flex items-center justify-center transition-colors",
            filters.hasPhone === true
              ? "bg-blue-100 text-blue-900 border-blue-200 hover:bg-blue-200"
              : "bg-white text-slate-700 border-line hover:bg-slate-50",
          )}
          title={filters.hasPhone === true ? "Hiển thị tất cả" : "Chỉ có số điện thoại"}
        >
          <LuPhone className="w-[18px] h-[18px]" />
        </button>
      </div>

      {/* Nút không có phone */}
      <div className="relative group">
        <button
          onClick={handleFilterNoPhone}
          className={clsx(
            "w-[38px] h-[38px] border rounded-df flex items-center justify-center transition-colors",
            filters.hasPhone === false
              ? "bg-blue-100 text-blue-900 border-blue-200 hover:bg-blue-200"
              : "bg-white text-slate-700 border-line hover:bg-slate-50",
          )}
          title={filters.hasPhone === false ? "Hiển thị tất cả" : "Không có số điện thoại"}
        >
          <LuPhoneMissed className="w-[17px] h-[17px]" />
        </button>
      </div>

      {/* Nút tin nhắn tôi đã xem */}
      <div className="relative group">
        <button
          onClick={handleFilterReadByMe}
          className={clsx(
            "w-[38px] h-[38px] border rounded-df flex items-center justify-center transition-colors",
            filters.readByMe
              ? "bg-blue-100 text-blue-900 border-blue-200 hover:bg-blue-200"
              : "bg-white text-slate-700 border-line hover:bg-slate-50",
          )}
          title={filters.readByMe ? "Hiển thị tất cả" : "Tin nhắn tôi đã xem"}
        >
          <LuView size={16} />
        </button>
      </div>

      {/* Nút filter theo Ad ID */}
      <div className="relative" ref={adIdDropdownRef}>
        <button
          onClick={() => setIsAdIdDropdownOpen(!isAdIdDropdownOpen)}
          className={clsx(
            "w-[38px] h-[38px] border rounded-df flex items-center justify-center transition-colors",
            filters.adId
              ? "bg-blue-100 text-blue-900 border-blue-200 hover:bg-blue-200"
              : "bg-white text-slate-700 border-line hover:bg-slate-50",
          )}
          title={filters.adId ? `Ad ID: ${filters.adId}` : "Lọc theo ID quảng cáo"}
        >
          <LuMegaphone className="w-[18px] h-[18px]" />
        </button>

        {/* Dropdown cho Ad ID input */}
        {isAdIdDropdownOpen && (
          <div className="absolute top-full right-0 mt-2 w-[280px] bg-white border border-line rounded-md shadow-lg z-50">
            <div className="p-3 border-b border-line">
              <div className="text-[0.85rem] font-semibold text-slate-700">
                Lọc theo ID quảng cáo
              </div>
            </div>
            <div className="p-3">
              <input
                type="text"
                value={adIdInput}
                onChange={(e) => setAdIdInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAdIdSubmit()
                  } else if (e.key === "Escape") {
                    setIsAdIdDropdownOpen(false)
                  }
                }}
                placeholder="Nhập ID quảng cáo"
                className="w-full px-3 py-2 border border-line rounded-md text-[0.85rem] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
              />
              <div className="flex items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={handleAdIdSubmit}
                  className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-[0.8rem] rounded-md hover:bg-blue-700 transition-colors"
                >
                  Áp dụng
                </button>
                {filters.adId && (
                  <button
                    type="button"
                    onClick={handleAdIdClear}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 text-[0.8rem] rounded-md hover:bg-slate-200 transition-colors"
                  >
                    Xóa
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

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
