"use client"

import { useChannels } from "@/context/ChannelContext"
import { Channel } from "@/features/channel/types"
import { FacebookConversation } from "@/features/facebook/types"
import { ChevronsUpDown } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"

interface Props {
  channel: Channel
  conversations: FacebookConversation[]
  selectedId?: number
  onSelect: (id: number) => void
}

export default function ConversationListSidebar({
  channel,
  conversations,
  selectedId,
  onSelect,
}: Props) {
  const channels = useChannels()
  const router = useRouter()
  const [openDropdown, setOpenDropdown] = useState(false)

  const handleChangeChannel = (channelId: number) => {
    setOpenDropdown(false)
    router.push(`/chat/${channelId}`)
  }

  return (
    <div className="max-h-full border-r border-line flex flex-col bg-gray-50">
      <div className="min-h-[98px] max-h-[98px] relative p-4 border-b border-line">
        {/* Channel Dropdown Button */}
        <button
          type="button"
          onClick={() => setOpenDropdown((prev) => !prev)}
          className="w-full shadow p-2 border border-line bg-white rounded-md flex items-center gap-2.5"
        >
          <Image
            src={`https://graph.facebook.com/v19.0/${channel.providerId}/picture?type=large`}
            alt="Provider"
            width={45}
            height={45}
            className="rounded-df"
          />
          <div className="text-left flex-1 overflow-hidden">
            <h4 className="font-bold text-[1.04rem] leading-none mb-1.5 mt-1 truncate">
              {channel.providerName}
            </h4>
            <p className="font-medium text-sm truncate text-gray-500">ID: {channel.providerId}</p>
          </div>
          <span className="text-gray-400 text-sm">
            <ChevronsUpDown size={19} />
          </span>
        </button>

        {/* Dropdown */}
        {openDropdown && (
          <div className="custom-scrollbar absolute z-10 mt-2 w-full bg-white shadow border border-line rounded-md max-h-[500px] overflow-x-visible overflow-y-auto">
            {channels.map((ch) => (
              <div
                key={ch.id}
                onClick={() => handleChangeChannel(ch.id)}
                className={`px-4 py-2 hover:bg-gray-100 cursor-pointer ${
                  ch.id === channel.id ? "bg-gray-100 font-semibold" : ""
                }`}
              >
                <div className="text-sm font-medium mb-1">{ch.providerName}</div>
                <div className="text-xs text-gray-500 font-medium">{ch.providerId}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="custom-scrollbar max-h-[calc(100vh-98px-72px)] flex-1 overflow-y-auto pb-10">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`p-3 cursor-pointer hover:bg-gray-100 ${conv.id === selectedId ? "bg-gray-200 font-semibold" : ""}`}
          >
            <div className="font-medium pb-2">{conv.userName || "Người dùng ẩn danh"}</div>
            <div className="text-[13px] font-medium text-gray-500 truncate">
              {conv.snippet || "..."}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
