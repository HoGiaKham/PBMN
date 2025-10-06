"use client"

import { useChannels } from "@/context/ChannelContext"
import { FacebookConversation } from "@/features/facebook/types"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { ChevronsUpDown } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import ChannelDropdown from "./ChannelDropdown"; // 👈 import component mới

interface Props {
  groupChannelChat: GroupChannelChat
  conversations: FacebookConversation[]
  selectedId?: number
  onSelect: (id: number) => void
}

export default function GroupConversationListSidebar({
  groupChannelChat,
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
    <div className="max-h-full border-r border-line flex flex-col bg-white relative">
      {/* Header */}
      <div className="h-[85px] max-h-[85px] relative p-3 border-b border-line">
        <button
          type="button"
          onClick={() => setOpenDropdown((prev) => !prev)}
          className="w-full p-2 border border-line bg-white rounded-df flex items-center gap-2.5 transition hover:bg-gray-50 relative z-[1001]"
        >
          <div className="text-left flex-1 overflow-hidden">
            <h4 className="font-bold text-[0.9rem] leading-none mb-1.5 mt-1 line-clamp-1">
              {groupChannelChat.name}
            </h4>
            <p className="font-medium text-[0.775rem] line-clamp-1 text-slate-700">
              ID: {groupChannelChat.id}
            </p>
          </div>
          <span
            className={`text-gray-400 text-sm transition-transform ${openDropdown ? "rotate-180" : "rotate-0"
              }`}
          >
            <ChevronsUpDown size={19} />
          </span>
        </button>

        {/* Dropdown Component */}
        <ChannelDropdown
          open={openDropdown}
          channels={channels}
          currentChannelId={groupChannelChat.id}
          onClose={() => setOpenDropdown(false)}
          onSelect={handleChangeChannel}
        />
      </div>

      {/* Conversation List */}
      <div className="custom-scrollbar max-h-[calc(100vh-85px-62px)] flex-1 overflow-y-scroll">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`p-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-r border-line flex items-center gap-2.5 ${conv.id === selectedId ? "bg-slate-100 font-semibold" : ""}`}
          >
            <Image
              src={`/images/avatar-placeholder.png`}
              alt="Provider"
              width={40}
              height={40}
              className="max-h-[40px] rounded-full border border-line"
            />
            <div className="">
              <div className="font-medium pb-0.5 line-clamp-1">
                {conv.userName || "Người dùng ẩn danh"}
              </div>
              <div className="text-[0.75rem] font-medium text-gray-500 line-clamp-1">
                {conv.snippet || "..."}
              </div>
              <div className="text-[0.75rem] font-medium text-gray-500 line-clamp-1">
                {groupChannelChat.channelMetadata?.[conv.channelId].providerName}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
