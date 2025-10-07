"use client"

import { sendFacebookMessage } from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/types"
import { Send } from "lucide-react"
import React, { useEffect, useRef, useState } from "react"
import ChatMessageItem from "./message-render/ChatMessageItem"

interface ChatMessagesProps {
  conversationId?: number
  channelId?: number
  psid?: string
  messages: FacebookMessage[]
  loading: boolean
  reloadMessages: () => Promise<void>
}

export default function ChatMessage({
  conversationId,
  psid,
  channelId,
  messages,
  loading,
  reloadMessages,
}: ChatMessagesProps) {
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!loading) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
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
        setInput("")
        await reloadMessages()
      } else {
        alert("❌ Gửi tin nhắn thất bại")
      }
    } catch (error) {
      console.error(error)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="h-[calc(100%-60px)] flex flex-col bg-slate-100">
      <div className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-4">
        {loading ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Đang tải tin nhắn...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Không tìm thấy tin nhắn
          </div>
        ) : (
          messages.map((msg) => <ChatMessageItem key={msg.id} message={msg} />)
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Nhập tin nhắn */}
      <form onSubmit={handleSend} className="p-4 border-t border-line flex items-center gap-2 bg-white">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Nhập tin nhắn..."
          className="flex-1 px-3 py-2 border border-line rounded-df font-medium focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          className="bg-primary hover:bg-primary-hover text-white p-2 rounded-df"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
