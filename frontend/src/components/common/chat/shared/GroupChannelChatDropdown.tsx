"use client"

import { AvatarGroupChannelChatCompact } from "@/components/common/AvatarGroupList"
import SearchInput from "@/components/common/form/SearchInput"
import type { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { useMemo, useState, useRef, useEffect } from "react"
import { MiniPresence } from "@/components/common/animations"
import clsx from "clsx"

interface ChannelDropdownProps {
  open: boolean
  groupChannelChats: GroupChannelChat[]
  currentChannelId: string
  onSelect: (id: string) => void
  onClose: () => void
  triggerRef?: React.RefObject<HTMLElement | null>
}

export default function GroupChannelChatDropdown({
  open,
  groupChannelChats,
  currentChannelId,
  onSelect,
  onClose,
  triggerRef,
}: ChannelDropdownProps) {
  const [query, setQuery] = useState("")
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node

      // Không đóng nếu click vào dropdown hoặc trigger button
      const isClickInsideDropdown = dropdownRef.current?.contains(target)
      const isClickOnTrigger = triggerRef?.current?.contains(target)

      if (!isClickInsideDropdown && !isClickOnTrigger) {
        onClose()
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => {
        document.removeEventListener("mousedown", handleClickOutside)
      }
    }
  }, [open, onClose, triggerRef])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return groupChannelChats
    return groupChannelChats.filter(
      (ch) => ch.name.toLowerCase().includes(q) || String(ch.id).toLowerCase().includes(q),
    )
  }, [query, groupChannelChats])

  return (
    <MiniPresence isOpen={open}>
      {({ state, onTransitionEnd }) => (
        <div
          ref={dropdownRef}
          onTransitionEnd={onTransitionEnd}
          className={clsx(
            "presence-slide-top absolute left-0 mt-2 z-[1001] w-[calc(100vw-1rem)] max-w-[calc(100vw-1rem)] sm:w-auto sm:max-w-none sm:min-w-[400px] lg:min-w-[600px] ml-0 sm:ml-2 bg-white rounded-md shadow-xl border border-line",
            state === "enter" && "presence-slide-top--enter",
            state === "exit" && "presence-slide-top--exit",
          )}
        >
          <div className="p-2 sm:p-2.5 border-b border-line">
            <SearchInput
              placeholder="Tìm kiếm kênh..."
              className="w-full shadow-none"
              onChange={(val) => setQuery(val)}
            />
          </div>

          <div className="overflow-y-auto custom-scrollbar max-h-[50vh] sm:max-h-[400px] p-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs sm:text-sm text-slate-500">
                Không có kết quả
              </p>
            ) : (
              filtered.map((ch) => (
                <div
                  key={ch.id}
                  onClick={() => onSelect(ch.id)}
                  className={clsx(
                    "px-2 sm:px-4 py-2 sm:py-3 cursor-pointer flex items-center gap-2 sm:gap-3 hover:bg-gray-100 transition active:bg-gray-100",
                    ch.id === currentChannelId && "bg-gray-100 font-semibold",
                  )}
                >
                  <AvatarGroupChannelChatCompact items={ch.channels} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs sm:text-[0.85rem] font-medium truncate">{ch.name}</div>
                    <div className="text-[0.7rem] sm:text-[0.775rem] font-medium text-slate-500">
                      {ch.channels.length} trang
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </MiniPresence>
  )
}
