"use client"

import { useChannels } from "@/context/ChannelContext"
import { Channel } from "@/features/channel/types"
import { FacebookConversation } from "@/features/facebook/types"
import { ChevronsUpDown } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import ChannelDropdown from "./ChannelDropdown"; // 👈 import component mới
import { formatMessageTime } from "@/lib/server"

interface Props {
  channel: Channel
  conversations: FacebookConversation[]
  selectedId?: number
  onSelect: (id: number) => void
  isLoading?: boolean
  isFetchingNextPage?: boolean
  hasNextPage?: boolean
  onLoadMore?: () => void
  error?: Error | null
}

export default function ConversationListSidebar({
  channel,
  conversations,
  selectedId,
  onSelect,
  isFetchingNextPage,
  hasNextPage,
  onLoadMore,
}: Props) {
  const channels = useChannels()
  const router = useRouter()
  const [openDropdown, setOpenDropdown] = useState(false)
  const listRef = useRef<HTMLDivElement | null>(null);

  const handleChangeChannel = (channelId: number) => {
    setOpenDropdown(false)
    router.push(`/chat/${channelId}`)
  }

  // Sự kiện scroll kích hoạt việc load thêm dữ liệu
  useEffect(() => {
    const el = listRef.current;
    if (!el || !onLoadMore) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;

      // Khi cuộn gần cuối (cách 200px)
      if (scrollTop + clientHeight >= scrollHeight - 200) {
        if (hasNextPage && !isFetchingNextPage) {
          onLoadMore();
        }
      }
    };

    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  return (
    <div className="max-h-full border-r border-line flex flex-col bg-white relative">
      {/* Header */}
      <div className="h-[85px] max-h-[85px] relative p-3 border-b border-line">
        <button
          type="button"
          onClick={() => setOpenDropdown((prev) => !prev)}
          className="w-full p-2 border border-line bg-white rounded-df flex items-center gap-2.5 transition hover:bg-gray-50 relative"
        >
          <Image
            src={`https://graph.facebook.com/v23.0/${channel.providerId}/picture?type=large`}
            alt="Provider"
            width={40}
            height={40}
            className="rounded-df"
          />
          <div className="text-left flex-1 overflow-hidden">
            <h4 className="font-bold text-[0.9rem] leading-none mb-1.5 mt-1 line-clamp-1">
              {channel.providerName}
            </h4>
            <p className="font-medium text-[0.775rem] line-clamp-1 text-slate-700">
              ID: {channel.providerId}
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
          currentChannelId={channel.id}
          onClose={() => setOpenDropdown(false)}
          onSelect={handleChangeChannel}
        />
      </div>

      {/* Conversation List */}
      <div
        ref={listRef}
        className="custom-scrollbar max-h-[calc(100vh-85px-62px)] flex-1 overflow-y-scroll"
      >
        {conversations.map((conv) => (
          <div
            key={conv.id}
            onClick={() => {
              if (conv.id === selectedId) return
              onSelect(conv.id)
            }}
            className={`p-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-r border-line flex items-center gap-2.5 ${conv.id === selectedId ? "bg-slate-100 font-semibold" : ""
              }`}
          >
            <Image
              src={`/images/avatar-placeholder.png`}
              alt="Provider"
              width={40}
              height={40}
              className="max-h-[40px] rounded-full border border-line"
            />
            <div className="flex-1">
              <div className="font-medium pb-0.5 line-clamp-1">
                {conv.userName || "Người dùng ẩn danh"}
              </div>
              <div className="flex items-center justify-between w-full gap-3 mt-0.5">
                <div className="flex-1 text-[0.725rem] leading-none font-medium text-slate-500 line-clamp-1">
                  {conv.snippet || "..."}
                </div>
                {conv.lastMessageAt &&
                  <div className="text-[0.7rem] leading-none font-medium text-slate-500 line-clamp-1">
                    {formatMessageTime(conv.lastMessageAt)}
                  </div>
                }
              </div>
            </div>
          </div>
        ))}

        {isFetchingNextPage && (
          <div className="py-3 text-center text-slate-500 text-sm">
            Đang tải thêm...
          </div>
        )}
      </div>
    </div>
  )
}
