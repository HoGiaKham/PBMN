'use client'

import { getFacebookMessages, sendFacebookMessage } from '@/features/facebook/services/facebook-message-service'
import { FacebookMessage } from '@/features/facebook/types'
import React, { useEffect, useState } from 'react'
import { Send } from 'lucide-react'

interface ChatMessagesProps {
  conversationId?: number
  channelId?: number
  psid?: string
}

export default function ChatMessages({ conversationId, psid, channelId }: ChatMessagesProps) {
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  const fetchMessages = async () => {
    if (!conversationId) return;
    setLoading(true)
    const data = await getFacebookMessages(conversationId)
    setMessages(data)
    setLoading(false)
  }

  useEffect(() => {
    if (conversationId) {
      fetchMessages()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId])

  const handleSend = async (e: any) => {
    e.preventDefault();

    if (!input.trim() || sending) return
    if (!psid || !conversationId || !channelId) return

    setSending(true)

    try {
      const success = await sendFacebookMessage({ psid, conversationId, channelId, message: input })

      if (success) {
        setInput('')
        await fetchMessages()
      } else {
        alert('❌ Gửi tin nhắn thất bại')
      }
      setSending(false)
    } catch (error) {
      console.log(error);
      setSending(false)
    }
  }

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="flex-1 p-4 overflow-y-auto space-y-2">
        {loading ? (
          <div className="text-gray-500 text-center mt-10">Đang tải tin nhắn...</div>
        ) : messages.length === 0 ? (
          <div className="text-gray-500 text-center mt-10">Chưa có tin nhắn</div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`px-4 py-2 rounded-lg max-w-[70%] ${msg.direction === 'outbound'
                  ? 'bg-blue-500 text-white rounded-br-none'
                  : 'bg-gray-200 text-gray-900 rounded-bl-none'
                  }`}
              >
                {msg.message}
                <div className="text-[10px] text-gray-400 mt-1 text-right">
                  {new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Nhập và gửi tin nhắn */}
      <form onSubmit={handleSend} className="p-4 border-t flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập tin nhắn..."
          className="flex-1 px-3 py-2 border rounded-lg focus:outline-none"
        />
        <button
          type='submit'
          disabled={sending}
          className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-lg"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
