'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Channel } from '@/features/channel/types'
import { getFacebookConversations } from '@/features/facebook/services/facebook-conversation-service'
import { syncFacebookMessages } from '@/features/facebook/services/facebook-message-service'
import { FacebookConversation } from '@/features/facebook/types'

import ChatMessage from './ChatMessage'
import ChatMessageHeader from './ChatMessagesHeader'
import ConversationInfoSidebar from './ConversationInfoSidebar'
import ConversationListSidebar from './ConversationListSidebar'

interface ChatPageProps {
  channel: Channel;
}

export default function ChatPage({ channel }: ChatPageProps) {
  const [conversations, setConversations] = useState<FacebookConversation[]>([])
  const [loading, setLoading] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const selectedId = Number(searchParams.get('conversationId'))

  const selectedConversation = conversations.find((c) => c.id === selectedId)

  // Load danh sách hội thoại
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const data = await getFacebookConversations(channel.id)
        setConversations(data)
      } catch (error) {
        console.error('Lỗi tải hội thoại:', error)
      }
    }

    fetchConversations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel.id])

  // 
  const handleSelectConversation = (id: number) => {
    router.replace(`?conversationId=${id}`)
  }

  // Đồng bộ cuộc hội thoại
  const handleSync = async () => {
    if (!selectedConversation) return
    try {
      setLoading(true)
      const result = await syncFacebookMessages(selectedConversation.id)
      setLoading(false)

      if (result) {
        alert('✅ Đồng bộ thành công')
      } else {
        alert('❌ Lỗi khi đồng bộ tin nhắn')
      }
    } catch (error) {
      setLoading(false)
      console.error('Lỗi sync:', error)
    }
  }

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full grid grid-cols-[300px_1fr_340px] text-sm">
      {/* Sidebar */}
      <ConversationListSidebar
        channel={channel}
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
        />

        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={channel.id}
        />
      </main>

      {/* Info Sidebar */}
      <ConversationInfoSidebar conversation={selectedConversation} />
    </div>
  )
}
