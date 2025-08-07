'use client'

import { Channel } from '@/features/channel/types'
import { getFacebookConversations } from '@/features/facebook/services/facebook-conversation-service'
import { syncFacebookMessages } from '@/features/facebook/services/facebook-message-service'
import { FacebookConversation } from '@/features/facebook/types'
import { Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import ChatMessages from './ChatMessages'

export default function ChatPage({ channel }: { channel: Channel }) {
  const [conversations, setConversations] = useState<FacebookConversation[]>([])
  const [selectedId, setSelectedId] = useState<number>()
  const [loading, setLoading] = useState(false)
  const [synced, setSynced] = useState(false)

  const selectedConversation = conversations.find((c) => c.id === selectedId)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getFacebookConversations(channel.id)
        setConversations(data)
      } catch (error) {
        console.error('Lỗi tải hội thoại:', error)
      }
    }

    fetchData()
  }, [channel.id])

  const handleSync = async () => {
    if (!selectedConversation) return
    try {
      setLoading(true)
      const result = await syncFacebookMessages(selectedConversation.id)
      setLoading(false)
      setSynced(result)
      if (result) {
        alert('✅ Đồng bộ thành công')
        // Optionally: gọi hàm reload lại messages ở cha
      } else {
        alert('❌ Lỗi khi đồng bộ tin nhắn')
      }
    } catch (error) {
      setLoading(false)
      console.log(error)
    }
  }

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full grid grid-cols-[280px_1fr_300px] text-sm">
      {/* Sidebar */}
      <aside className="border-r border-line flex flex-col bg-gray-50">
        <div className="p-4 font-bold text-lg border-b border-line">
          {channel.providerName}
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setSelectedId(conv.id)}
              className={`p-3 cursor-pointer hover:bg-gray-100 ${conv.id === selectedId ? 'bg-gray-200 font-semibold' : ''}`}
            >
              <div>{conv.userName || 'Người dùng ẩn danh'}</div>
              <div className="text-xs text-gray-500 truncate">{conv.snippet || '...'}</div>
            </div>
          ))}
        </div>
      </aside>

      {/* Chat chính */}
      <main className="flex flex-col h-full">
        <div className="p-4 border-b border-line flex justify-between items-center">
          <div className="font-semibold">{selectedConversation?.userName || 'Chưa chọn hội thoại'}</div>
          <Info className="w-5 h-5 text-gray-500" />
          <div className="flex justify-end">

            <button
              onClick={handleSync}
              disabled={loading}
              className="mb-4 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded"
            >
              {loading ? 'Đang đồng bộ...' : 'Đồng bộ từ Facebook'}
            </button>
          </div>
        </div>

        {/* Sử dụng component ChatMessages */}
        <ChatMessages conversationId={selectedId} psid={selectedConversation?.psid} channelId={channel.id} />
      </main>

      {/* Info panel */}
      <aside className="border-l border-line p-4 bg-gray-50">
        <h3 className="font-semibold text-lg mb-2">Thông tin</h3>
        {selectedConversation ? (
          <div className="space-y-2">
            <p><strong>ID:</strong> {selectedConversation.id}</p>
            <p><strong>Tên:</strong> {selectedConversation.userName}</p>
            <p><strong>Cập nhật:</strong> {selectedConversation.updatedAt}</p>
          </div>
        ) : (
          <p className="text-gray-500">Chưa chọn hội thoại.</p>
        )}
      </aside>
    </div>
  )
}
