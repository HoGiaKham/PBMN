'use client'

import {
  getFacebookMessages,
  sendFacebookMessage,
} from '@/features/facebook/services/facebook-message-service'
import { FacebookMessage } from '@/features/facebook/types'
import { formatMessageTime } from '@/lib/server'
import clsx from 'clsx'
import { Send } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'

interface ChatMessagesProps {
  conversationId?: number
  channelId?: number
  psid?: string
}

export default function ChatMessage({ conversationId, psid, channelId }: ChatMessagesProps) {
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchMessages = async () => {
    if (!conversationId) return
    setLoading(true)
    const data = await getFacebookMessages(conversationId)
    setMessages(data)
    setLoading(false)
  }

  useEffect(() => {
    if (conversationId) {
      fetchMessages()
    } else {
      setMessages([])
      setInput('')
      setSending(false)
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId])

  // Scroll sau mỗi lần render tin nhắn
  useEffect(() => {
    if (!loading) scrollToBottom()
  }, [messages, loading])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || sending || !psid || !conversationId || !channelId) return

    setSending(true)

    try {
      const success = await sendFacebookMessage({
        psid,
        conversationId,
        channelId,
        message: input,
      })

      if (success) {
        setInput('')
        await fetchMessages()
      } else {
        alert('❌ Gửi tin nhắn thất bại')
      }
    } catch (error) {
      console.error(error)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="h-[calc(100%-60px)] flex flex-col bg-white">
      <div className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-2">
        {loading ? (
          <div className="text-gray-500 text-center mt-10 font-semibold">Đang tải tin nhắn...</div>
        ) : messages.length === 0 ? (
          <div className="text-gray-500 text-center mt-10 font-semibold">Chưa có tin nhắn</div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`w-full`}>
              <div
                className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`px-4 py-3 rounded-lg font-medium max-w-[70%] ${
                    msg.direction === 'outbound'
                      ? 'bg-blue-500 text-white rounded-br-none'
                      : 'bg-gray-200 text-gray-900 rounded-bl-none'
                  }`}
                >
                  {msg.message}
                </div>
              </div>
              <div
                className={clsx(
                  'text-[12px] text-gray-600 mt-1 font-medium',
                  msg.direction === 'outbound' ? 'text-right' : 'text-left',
                )}
              >
                {formatMessageTime(msg.sentAt)}
              </div>
            </div>
          ))
        )}

        {/* Anchor cuối để scroll tới */}
        <div ref={messagesEndRef} />
      </div>

      {/* Nhập và gửi tin nhắn */}
      <form onSubmit={handleSend} className="p-4 border-t border-line flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập tin nhắn..."
          className="flex-1 px-3 py-2 border border-line rounded-df font-medium focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-df"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
