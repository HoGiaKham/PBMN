"use client"

import SearchInput from "@/components/common/form/SearchInput"
import type { Channel } from "@/features/channel/types"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import clsx from "clsx"
import Image from "next/image"
import { useEffect, useMemo, useRef, useState } from "react"
import { LuChevronDown as ChevronDown } from "react-icons/lu"
import { MiniPresence } from "@/components/common/animations"

interface Props {
  channels: Channel[]
  selectedChannel: Channel
  onSelect: (channelId: string) => void
  onClose?: () => void
  position?: "left" | "right"
}

/**
 * ChannelDropdown component cho Settings Sidebar
 * Bao gồm trigger button và dropdown list với search
 */
export default function ChannelDropdown({
  channels,
  selectedChannel,
  onSelect,
  onClose,
  position = "left",
}: Props) {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node
      if (!btnRef.current?.contains(t) && !popRef.current?.contains(t)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onEsc)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onEsc)
    }
  }, [open])

  // Filter channels based on search
  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return channels
    return channels.filter(
      (ch) =>
        ch.providerName.toLowerCase().includes(q) ||
        String(ch.providerId).toLowerCase().includes(q),
    )
  }, [channels, searchQuery])

  useEffect(() => {
    if (!open) setSearchQuery("")
  }, [open])

  const handleSelectChannel = (channelId: string) => {
    if (channelId !== selectedChannel.id) {
      onSelect(channelId)
    }
    setOpen(false)
    setSearchQuery("")
    onClose?.()
  }

  return (
    <div className="relative max-w-full">
      {/* Trigger Button */}
      <button
        type="button"
        tabIndex={-1}
        ref={btnRef}
        className="w-full flex items-center justify-start text-left gap-6 p-2 rounded-md bg-slate-50 border border-line hover:bg-slate-100 transition-colors cursor-pointer"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex-1 flex items-start gap-3">
          <Image
            src={getFacebookPictureUrl(selectedChannel.providerId)}
            alt={selectedChannel.providerName}
            width={40}
            height={40}
            className="min-w-[40px] min-h-[40px] max-w-[40px] max-h-[40px] rounded-md object-cover"
          />
          <div className="flex-1 min-w-0">
            <h2 className="select-none cursor-pointer text-[0.85rem] font-semibold text-slate-800 line-clamp-1">
              {selectedChannel.providerName}
            </h2>
            <p className="select-none cursor-pointer text-[0.725rem] mt-1 text-slate-500">
              ID: {selectedChannel.providerId}
            </p>
          </div>
        </div>
        <ChevronDown
          className={clsx("w-4.5 h-4.5 text-slate-400 transition-transform", open && "rotate-180")}
        />
      </button>

      {/* Dropdown List */}

      <MiniPresence isOpen={open}>
        {({ state, onTransitionEnd }) => (
          <div
            ref={popRef}
            onTransitionEnd={onTransitionEnd}
            className={clsx(
              "presence-slide-top absolute mt-2 z-[1001] bg-white rounded-md shadow-xl border border-line",
              position === "left" ? "left-0" : "right-0",
              state === "enter" && "presence-slide-top--enter",
              state === "exit" && "presence-slide-top--exit",
            )}
          >
            {/* Dropdown Container */}
            {/* Search */}
            <div className="p-2 border-b border-line shrink-0">
              <SearchInput
                placeholder="Tìm kiếm trang..."
                className="w-full shadow-none"
                onChange={(val) => setSearchQuery(val)}
                debounceDelay={0}
                autoFocus={true}
              />
            </div>

            {/* Channel List */}
            <div className="min-w-[900px] max-h-[400px] overflow-y-auto custom-scrollbar">
              {filteredChannels.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">Không có kết quả</p>
              ) : (
                <div className="w-full py-1 min-h-full border-r border-line grid grid-cols-2">
                  {filteredChannels.map((ch) => (
                    <div
                      key={ch.id}
                      onClick={() => handleSelectChannel(String(ch.id))}
                      className={clsx(
                        "w-full flex items-start gap-3 px-2 py-1.5 hover:bg-slate-50 transition-colors cursor-pointer",
                        String(ch.id) === selectedChannel.id && "bg-blue-50",
                      )}
                    >
                      <Image
                        src={getFacebookPictureUrl(ch.providerId)}
                        alt={ch.providerName}
                        width={40}
                        height={40}
                        className="rounded-df border border-line min-w-[40px] min-h-[40px] max-w-[40px] max-h-[40px]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[0.8rem] text-slate-800 line-clamp-1">
                          {ch.providerName}
                        </p>
                        <p className="text-[0.725rem] mt-1 text-slate-500">ID: {ch.providerId}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}
