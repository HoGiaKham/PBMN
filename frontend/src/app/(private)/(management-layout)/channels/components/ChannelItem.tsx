"use client"

import { Channel } from "@/features/channel/types"
import Image from "next/image"
import { getFacebookPictureUrl } from "@/lib/utils/facebook"
import Link from "next/link"

interface ChannelItemProps {
  channel: Channel
  isSelected?: boolean
  onToggleSelect?: (id: number) => void
  showCheckbox?: boolean
  selectable?: boolean
}

/**
 * ✅ ChannelItem giữ nguyên layout & CSS gốc của danh sách channel
 */
export default function ChannelItem({
  channel,
  isSelected = false,
  onToggleSelect,
  showCheckbox = true,
  selectable = true,
}: ChannelItemProps) {
  const handleToggle = () => {
    if (selectable && onToggleSelect) onToggleSelect(channel.id)
  }

  return (
    <div
      onClick={handleToggle}
      className={`cursor-pointer block bg-white rounded-df p-2 border ${
        isSelected ? "border-primary" : "border-line hover:border-primary"
      }`}
    >
      <div className="flex gap-3 pl-1 items-center">
        {showCheckbox && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => handleToggle()}
            onClick={(e) => e.stopPropagation()} // ✅ tránh double toggle khi click trực tiếp checkbox
            className="accent-primary cursor-pointer w-3.5 h-3.5" // ✅ tăng kích thước
          />
        )}

        <div className="flex gap-3 flex-1 items-start">
          <Image
            src={getFacebookPictureUrl(channel.providerId)}
            alt={`${channel.accountId} avatar`}
            width={50}
            height={50}
            className="min-w-[50px] max-h-[50px] rounded-sm"
          />

          <div className="flex flex-col">
            <Link
              href={`chat/${channel.id}`}
              onClick={(e) => {
                e.stopPropagation()
                e.nativeEvent.stopImmediatePropagation()
              }} // ✅ chặn hoàn toàn event bubbling
              className="font-semibold text-[0.85rem] text-slate-900 leading-normal mb-1 line-clamp-1 hover:text-primary hover:underline relative z-[1]"
            >
              {channel.providerName}
            </Link>
            <div className="text-[0.775rem] text-slate-700 font-medium mb-1">
              ID: {channel.providerId}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
