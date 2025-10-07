"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"

import {
  getFacebookMessages,
  syncFacebookMessages,
} from "@/features/facebook/services/facebook-message-service"
import { FacebookConversation, FacebookMessage } from "@/features/facebook/types"

import { showToast } from "@/components/common/ToastMessage"
import { useChatMessage, useConversationUpdate } from "@/context/ChatEventContext"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { useGroupConversationInfiniteQuery } from "@/hooks/queries/useConversationQuery"
import ChatMessage from "../../components/ChatMessage"
import ChatMessageHeader from "../../components/ChatMessagesHeader"
import ConversationInfoSidebar from "../../components/ConversationInfoSidebar"
import GroupConversationListSidebar from "./GroupConversationListSidebar"

interface ChatPageProps {
  groupChannelChat: GroupChannelChat
}

export default function GroupChatPage({ groupChannelChat }: ChatPageProps) {
  const groupIds = useMemo(() => groupChannelChat.channels.map((channel) => channel.id), [groupChannelChat.id])

  const {
    data: conversationsData,
    isLoading: isLoadingConversations,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    error: conversationsError,
  } = useGroupConversationInfiniteQuery({
    groupIds: groupIds,
    limit: 50,
    page: 1,
  })
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const selectedId = Number(searchParams.get("conversationId"))

  const [conversations, setConversations] = useState(conversationsData?.pages.flatMap(page => page.data) ?? [])

  useEffect(() => {
    setConversations(conversationsData?.pages.flatMap(page => page.data) ?? [])
  }, [conversationsData?.pages])

  const selectedConversation = useMemo(() =>
    conversations.find((c) => c.id === selectedId),
    [conversations, selectedId]
  )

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

  // 🔥 Listen to real-time message events
  useChatMessage(
    useCallback(
      (newMessage: FacebookMessage) => {
        // Only add message if it belongs to current conversation
        if (newMessage.conversationId === selectedId) {
          setMessages((prev) => {
            // Prevent duplicate messages
            if (prev.some((msg) => msg.id === newMessage.id)) {
              return prev
            }
            return [...prev, newMessage]
          })
        }
      },
      [selectedId]
    )
  )
  useConversationUpdate(
    useCallback(
      (updatedConversation: FacebookConversation) => {

        setConversations(prev => {
          const list = prev.filter(conv => updatedConversation.id !== conv.id);
          return [updatedConversation, ...list]
        })
      },
      []
    )
  )

  const handleSelectConversation = (id: number) => {
    router.replace(`?conversationId=${id}`)
  }

  const handleLoadMoreConversations = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])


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
        isLoading={isLoadingConversations}
        isFetchingNextPage={isFetchingNextPage}
        hasNextPage={hasNextPage}
        onLoadMore={handleLoadMoreConversations}
        error={conversationsError}
      />

      {/* Main Chat */}
      <main className="flex flex-col h-full min-h-full overflow-hidden">
        <ChatMessageHeader
          conversation={selectedConversation}
          loading={loading}
          onSync={handleSync}
          onReload={handleReload}
        />

        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={selectedConversation?.channelId}
          messages={messages}
          loading={loadingMessages}
          reloadMessages={handleReload}
        />
      </main>

      {/* Info Sidebar */}
      <ConversationInfoSidebar conversation={selectedConversation} />
    </div>
  )
}
