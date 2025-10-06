"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

import {
  getFacebookMessages,
  syncFacebookMessages,
} from "@/features/facebook/services/facebook-message-service"
import { FacebookConversation, FacebookMessage } from "@/features/facebook/types"

import { showToast } from "@/components/common/ToastMessage"
import { getFacebookConversationsByGroupIds } from "@/features/facebook/services/facebook-conversation-service"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import ChatMessageHeader from "./ChatMessagesHeader"
import ConversationInfoSidebar from "./ConversationInfoSidebar"
import GroupConversationListSidebar from "./GroupConversationListSidebar"

interface ChatPageProps {
  groupChannelChat: GroupChannelChat
}

export default function MultiChatPage({ groupChannelChat }: ChatPageProps) {
  const [conversations, setConversations] = useState<FacebookConversation[]>([])
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const selectedId = Number(searchParams.get("conversationId"))
  const selectedConversation = conversations.find((c) => c.id === selectedId)

  // Load danh sách hội thoại khi channel đổi
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const ids = groupChannelChat.channels.map((channel) => channel.id);
        const data = await getFacebookConversationsByGroupIds(ids)
        setConversations(data)
      } catch (error) {
        console.error("Lỗi tải hội thoại:", error)
      }
    }

    fetchConversations()
  }, [groupChannelChat, setConversations])

  // Load tin nhắn khi conversationId đổi
  useEffect(() => {
    const fetchMessages = async () => {
      if (!selectedId) {
        setMessages([])
        return
      }
      try {
        setLoadingMessages(true)
        const data = await getFacebookMessages(selectedId)
        setMessages(data)
      } catch (error) {
        console.error("Lỗi tải tin nhắn:", error)
      } finally {
        setLoadingMessages(false)
      }
    }

    fetchMessages()
  }, [selectedId])

  const handleSelectConversation = (id: number) => {
    router.replace(`?conversationId=${id}`)
  }

  // Đồng bộ cuộc hội thoại từ Facebook → DB
  const handleSync = async () => {
    if (!selectedConversation) return
    try {
      setLoading(true)
      const result = await syncFacebookMessages(selectedConversation.id)
      setLoading(false)

      if (result) {
        await handleReload() // reload tin nhắn sau khi sync thành công
        showToast({
          status: "success",
          type: "SUCCESS",
          title: "Đồng bộ tin nhắn",
          content: "Tin nhắn đã được đồng bộ thành công.",
        })
      } else {
        alert("❌ Lỗi khi đồng bộ tin nhắn")
      }
    } catch (error) {
      setLoading(false)
      console.error("Lỗi sync:", error)
    }
  }

  // Reload tin nhắn
  const handleReload = async () => {
    if (!selectedId) return
    try {
      setLoadingMessages(true)
      const data = await getFacebookMessages(selectedId)
      setMessages(data)
    } catch (error) {
      console.error("Lỗi reload tin nhắn:", error)
    } finally {
      setLoadingMessages(false)
    }
  }

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full grid grid-cols-[340px_1fr_340px] text-sm">
      {/* Sidebar */}
      <GroupConversationListSidebar
        groupChannelChat={groupChannelChat}
        conversations={conversations}
        selectedId={selectedId}
        onSelect={handleSelectConversation}
      />

      {/* Main Chat */}
      <main className="flex flex-col h-full min-h-full overflow-hidden">
        <ChatMessageHeader
          conversation={selectedConversation}
          loading={loading}
          onSync={handleSync}
          onReload={handleReload}
        />

        {/* <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={channel.id}
          messages={messages}
          loading={loadingMessages}
          reloadMessages={handleReload}
        /> */}
      </main>

      {/* Info Sidebar */}
      <ConversationInfoSidebar conversation={selectedConversation} />
    </div>
  )
}
