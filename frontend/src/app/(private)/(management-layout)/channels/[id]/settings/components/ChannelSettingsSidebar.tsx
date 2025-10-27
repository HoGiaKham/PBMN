"use client"

import { Channel } from "@/features/channel/types"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import ChannelDropdown from "./ChannelDropdown"
import clsx from "clsx"
import { BsChatSquareText, BsTags } from "react-icons/bs"

interface Props {
  channel: Channel
  activeTab: "templates" | "tags"
  onTabChange: (tab: "templates" | "tags") => void
  onChannelChange: (channelId: number) => void
}

export default function ChannelSettingsSidebar({
  channel,
  activeTab,
  onTabChange,
  onChannelChange,
}: Props) {
  const { data: channels = [] } = useChannelsQuery()

  return (
    <div className="w-ful h-full bg-white border-r border-line flex flex-col">
      {/* Channel Info with Dropdown */}
      <div className="p-3 border-b border-line flex-shrink-0">
        <ChannelDropdown
          channels={channels}
          selectedChannel={channel}
          onSelect={onChannelChange}
        />
      </div>

      {/* Settings Title */}
      <div className="px-4 py-3 border-b border-line flex-shrink-0">
        <h3 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
          Cài đặt trang
        </h3>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex-1 p-2 overflow-y-auto">
        <button
          onClick={() => onTabChange("templates")}
          className={clsx(
            "w-full flex items-center gap-3 px-3 py-2 rounded-df transition-colors text-left",
            activeTab === "templates"
              ? "bg-primary text-white"
              : "text-slate-700 hover:bg-slate-100",
          )}
        >
          <BsChatSquareText className="w-4.5 h-4.5 flex-shrink-0" />
          <div>
            <div className="font-medium text-[0.85rem]">Mẫu tin nhắn nhanh</div>
            <div
              className={clsx(
                "text-[0.75rem]",
                activeTab === "templates" ? "text-white/80" : "text-slate-500",
              )}
            >
              Quản lý template tin nhắn
            </div>
          </div>
        </button>

        <button
          onClick={() => onTabChange("tags")}
          className={clsx(
            "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left mt-1",
            activeTab === "tags"
              ? "bg-primary text-white"
              : "text-slate-700 hover:bg-slate-100",
          )}
        >
          <BsTags className="w-5 h-5 flex-shrink-0" />
          <div>
            <div className="font-medium text-sm">Thẻ hội thoại</div>
            <div
              className={clsx(
                "text-xs",
                activeTab === "tags" ? "text-white/80" : "text-slate-500",
              )}
            >
              Quản lý tags
            </div>
          </div>
        </button>
      </nav>
    </div>
  )
}

