"use client"

import { Channel } from "@/features/channel/types"
import { getFacebookPictureUrl } from "@/lib/utils/facebook"
import SearchInput from "@/components/common/form/SearchInput"
import clsx from "clsx"
import Image from "next/image"
import { useMemo, useState } from "react"
import { LuChevronDown as ChevronDown } from "react-icons/lu"

interface Props {
  channels: Channel[]
  selectedChannel: Channel
  onSelect: (channelId: number) => void
  onClose?: () => void
}

/**
 * ChannelDropdown component cho Settings Sidebar
 * Bao gồm trigger button và dropdown list với search
 */
export default function ChannelDropdown({ channels, selectedChannel, onSelect, onClose }: Props) {
  const [showDropdown, setShowDropdown] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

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

  const handleSelectChannel = (channelId: number) => {
    if (channelId !== selectedChannel.id) {
      onSelect(channelId)
    }
    setShowDropdown(false)
    setSearchQuery("")
    onClose?.()
  }

  const handleClose = () => {
    setShowDropdown(false)
    setSearchQuery("")
    onClose?.()
  }

  return (
    <div className="relative">
      {/* Trigger Button */}
      <div
        className="flex items-center gap-3 p-2 rounded-md bg-slate-50 border border-line hover:bg-slate-100 transition-colors cursor-pointer"
        onClick={() => setShowDropdown(!showDropdown)}
      >
        <Image
          src={getFacebookPictureUrl(selectedChannel.providerId)}
          alt={selectedChannel.providerName}
          width={40}
          height={40}
          className="rounded-lg"
        />
        <div className="flex-1 min-w-0">
          <h2 className="select-none cursor-default text-[0.85rem] font-semibold text-slate-800 truncate">
            {selectedChannel.providerName}
          </h2>
          <p className="select-none cursor-default text-[0.75rem] text-slate-500">
            ID: {selectedChannel.providerId}
          </p>
        </div>
        <ChevronDown
          className={clsx(
            "w-5 h-5 text-slate-400 transition-transform",
            showDropdown && "rotate-180",
          )}
        />
      </div>

      {/* Dropdown List */}
      {showDropdown && (
        <>
          {/* Backdrop */}
          <div className="fixed inset-0 z-10" onClick={handleClose} />

          {/* Dropdown Container */}
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-line rounded-lg shadow-xl z-20 max-h-[400px] overflow-hidden flex flex-col">
            {/* Search */}
            <div className="p-2 border-b border-line flex-shrink-0">
              <SearchInput
                placeholder="Tìm kiếm trang..."
                className="w-full shadow-none"
                onChange={(val) => setSearchQuery(val)}
                debounceDelay={0}
              />
            </div>

            {/* Channel List */}
            <div className="overflow-y-auto custom-scrollbar">
              {filteredChannels.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">Không có kết quả</p>
              ) : (
                <div className="py-1">
                  {filteredChannels.map((ch) => (
                    <div
                      key={ch.id}
                      onClick={() => handleSelectChannel(ch.id)}
                      className={clsx(
                        "flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer",
                        ch.id === selectedChannel.id && "bg-blue-50",
                      )}
                    >
                      <Image
                        src={getFacebookPictureUrl(ch.providerId)}
                        alt={ch.providerName}
                        width={40}
                        height={40}
                        className="rounded-lg"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[0.8rem] text-slate-800 truncate">
                          {ch.providerName}
                        </p>
                      </div>
                      {ch.id === selectedChannel.id && (
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

