"use client"

import { sendFacebookMessage } from "@/features/facebook/services/facebook-message-service"
import { FacebookMessage } from "@/features/facebook/types"
import { Send } from "lucide-react"
import React, { useEffect, useRef, useState } from "react"
import ChatMessageItem from "./message-render/ChatMessageItem"

// Extended message type with optimistic update status
type MessageWithStatus = FacebookMessage & {
  status?: 'sending' | 'sent' | 'failed'
  tempId?: string // Temporary ID for optimistic updates
}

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
  
  // Track optimistic messages (messages being sent)
  const [optimisticMessages, setOptimisticMessages] = useState<MessageWithStatus[]>([])

  // Merge real messages with optimistic messages
  const displayMessages: MessageWithStatus[] = [...messages, ...optimisticMessages]

  // Clear optimistic messages when conversation changes
  useEffect(() => {
    setOptimisticMessages([])
  }, [conversationId])

  useEffect(() => {
    if (!loading) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [displayMessages.length, loading])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || sending || !psid || !conversationId || !channelId) return

    const messageText = input.trim()
    const tempId = `temp-${Date.now()}` // Temporary ID for optimistic message
    
    // 🚀 Create optimistic message immediately
    const optimisticMessage: MessageWithStatus = {
      id: -1, // Temporary ID (will be replaced by real ID)
      tempId,
      conversationId,
      message: messageText,
      senderPsid: psid,
      direction: 'outbound',
      sentAt: new Date().toISOString(),
      status: 'sending', // Mark as sending
    }

    // Add optimistic message to display immediately
    setOptimisticMessages(prev => [...prev, optimisticMessage])
    setInput("") // Clear input immediately for better UX
    setSending(true)

    try {
      const success = await sendFacebookMessage({
        psid,
        conversationId,
        channelId,
        message: messageText,
      })

      if (success) {
        // ✅ Success: Remove optimistic message (real message will come from socket/reload)
        setOptimisticMessages(prev => prev.filter(msg => msg.tempId !== tempId))
        await reloadMessages() // This will fetch the real message from server
      } else {
        // ❌ Failed: Mark optimistic message as failed
        setOptimisticMessages(prev =>
          prev.map(msg =>
            msg.tempId === tempId ? { ...msg, status: 'failed' as const } : msg
          )
        )
        alert("❌ Gửi tin nhắn thất bại")
      }
    } catch (error) {
      console.error(error)
      // ❌ Error: Mark optimistic message as failed
      setOptimisticMessages(prev =>
        prev.map(msg =>
          msg.tempId === tempId ? { ...msg, status: 'failed' as const } : msg
        )
      )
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
        ) : displayMessages.length === 0 ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Không tìm thấy tin nhắn
          </div>
        ) : (
          displayMessages.map((msg) => (
            <ChatMessageItem 
              key={msg.tempId || msg.id} 
              message={msg} 
              status={msg.status}
            />
          ))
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
