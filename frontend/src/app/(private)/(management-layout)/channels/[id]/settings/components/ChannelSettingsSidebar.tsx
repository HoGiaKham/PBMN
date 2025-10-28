"use client"

import { Channel } from "@/features/channel/types"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import clsx from "clsx"
import { BsChatSquareText, BsTags } from "react-icons/bs"
import ChannelDropdown from "../../../../../../../components/common/ChannelDropdown"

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
        <h3 className="text-[0.825rem] font-bold text-slate-600 uppercase tracking-wide">
          Cài đặt trang
        </h3>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <button
          onClick={() => onTabChange("templates")}
          className={clsx(
            "w-full flex items-center gap-4 px-4 py-2 rounded-df transition-colors text-left",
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
                "text-[0.7rem]",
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
            "w-full flex items-center gap-4 px-4 py-2 rounded-df transition-colors text-left",
            activeTab === "tags"
              ? "bg-primary text-white"
              : "text-slate-700 hover:bg-slate-100",
          )}
        >
          <BsTags className="w-4.5 h-4.5 flex-shrink-0" />
          <div>
            <div className="font-medium text-[0.85rem]">Thẻ hội thoại</div>
            <div
              className={clsx(
                "text-[0.7rem]",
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

