"use client"

import { Channel } from "@/features/channel/types"
import Image from "next/image"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import Link from "next/link"
import { LuSettings as Settings } from "react-icons/lu"
import { PiCheckCircleBold, PiWarningCircleBold } from "react-icons/pi"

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
      className={`relative group cursor-pointer block bg-white rounded-df p-2 border ${isSelected ? "border-primary" : "border-line hover:border-primary"
        }`}
    >
      <div className="flex gap-3 pl-1 items-center">
        {showCheckbox && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => handleToggle()}
            onClick={(e) => e.stopPropagation()}
            className="accent-primary cursor-pointer w-3.5 h-3.5"
          />
        )}

        <div className="flex-1 flex items-center gap-3">
          <div className="flex gap-3 flex-1 items-start">
            <div className="relative flex-shrink-0">
              <Image
                src={getFacebookPictureUrl(channel.providerId)}
                alt={`${channel.providerId} avatar`}
                width={50}
                height={50}
                className="min-w-[50px] max-w-[50px] min-h-[50px] max-h-[50px] rounded-sm border border-line"
              />
            </div>

            <div className="flex flex-col flex-1 min-w-0">
              <Link
                prefetch={false}
                href={`/chat/${channel.id}`}
                onClick={(e) => {
                  e.stopPropagation()
                  e.nativeEvent.stopImmediatePropagation()
                }}
                className="group/link flex items-center gap-1.5 mb-1.5 relative z-[1] min-w-0"
              >
                {channel.accountChannels?.length && channel.accountChannels.length > 1 ? (
                  <PiWarningCircleBold
                    className="w-4 h-4 text-amber-500 flex-shrink-0"
                    title={`Cảnh báo: Kênh này đang được kết nối bởi ${channel.accountChannels.length} tài khoản`}
                  />
                ) : (
                  <PiCheckCircleBold
                    className="w-4 h-4 text-emerald-500 flex-shrink-0"
                    title="Kênh hoạt động bình thường"
                  />
                )}
                <span className="font-semibold text-[0.85rem] text-slate-700 leading-none group-hover/link:text-primary group-hover/link:underline line-clamp-1 min-w-0">
                  {channel.providerName}
                </span>
              </Link>
              <div className="text-[0.775rem] text-slate-500 font-medium leading-none">
                ID: {channel.providerId}
              </div>
            </div>
          </div>

          {/* Settings Button */}
          <Link
            prefetch={false}
            href={`/channels/${channel.id}/settings?tab=templates`}
            onClick={(e) => {
              e.stopPropagation()
              e.nativeEvent.stopImmediatePropagation()
            }}
            className="p-2 rounded-full hover:bg-slate-100 transition-colors relative z-[1]"
            title="Cài đặt"
          >
            <Settings className="w-4 h-4 text-slate-600 hover:text-primary" />
          </Link>
        </div>
      </div>

      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-50 pointer-events-none">
        <div className="bg-gray-900 text-white px-3 py-2 rounded-md shadow-xl text-[0.8rem] max-w-[300px] w-max break-words whitespace-normal">
          {channel.providerName}
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-gray-900"></div>
        </div>
      </div>
    </div>
  )
}
