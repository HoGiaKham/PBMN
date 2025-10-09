"use client"

import { FacebookMessage } from "@/features/facebook/types"
import { ArrowDown } from "lucide-react"
import { useEffect, useMemo, useCallback } from "react"
import ChatMessageItem from "@/components/common/chat/message-render/ChatMessageItem"
import { groupMessagesByTime } from "@/components/common/chat/message-render/messageUtils"
import { ChatInputSection } from "@/components/common/chat/ChatInputSection"
import { useChatScroll } from "@/hooks/useChatScroll"
import { useOptimisticMessages } from "@/hooks/useOptimisticMessages"
import { useSendMessage } from "@/hooks/useSendMessage"
import { useState } from "react"

type MessageWithStatus = FacebookMessage & {
  status?: "sending" | "sent" | "failed"
  tempId?: string
}

interface ChatMessagesProps {
  conversationId?: number
  channelId?: number
  pageId?: string
  pageName?: string
  psid?: string
  messages: FacebookMessage[]
  loading: boolean
}

export default function ChatMessage({
  conversationId,
  psid,
  channelId,
  messages,
  loading,
  pageId,
  pageName,
}: ChatMessagesProps) {
  const [input, setInput] = useState("")
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  // Hook: Optimistic messages
  const { optimisticMessages, setOptimisticMessages } = useOptimisticMessages(messages)

  // Merge messages - memo để tránh recompute
  const displayMessages = useMemo<MessageWithStatus[]>(
    () => [...messages, ...optimisticMessages],
    [messages, optimisticMessages],
  )

  // Group messages - memo
  const groupedMessages = useMemo(() => groupMessagesByTime(displayMessages), [displayMessages])

  // Hook: Scroll behavior
  const {
    messagesEndRef,
    messagesContainerRef,
    newMessageCount,
    handleScroll,
    scrollToBottom,
    scrollToBottomInstant,
    setShouldAutoScroll,
    setNewMessageCount,
  } = useChatScroll(displayMessages.length, loading)

  // Hook: Send message
  const { sending, handleSend: sendMessage } = useSendMessage({
    conversationId,
    channelId,
    psid,
    onOptimisticAdd: useCallback(
      (msg: MessageWithStatus) => {
        setOptimisticMessages((prev) => [...prev, msg])
      },
      [setOptimisticMessages],
    ),
    onOptimisticUpdate: useCallback(
      (tempId: string, status: "sending" | "sent" | "failed") => {
        setOptimisticMessages((prev) =>
          prev.map((msg) => (msg.tempId === tempId ? { ...msg, status } : msg)),
        )
      },
      [setOptimisticMessages],
    ),
    onOptimisticRemove: useCallback(
      (tempId: string) => {
        setOptimisticMessages((prev) => prev.filter((msg) => msg.tempId !== tempId))
      },
      [setOptimisticMessages],
    ),
  })

  // Clear state NGAY LẬP TỨC khi đổi conversation
  useEffect(() => {
    setOptimisticMessages([])
    setNewMessageCount(0)
    setShouldAutoScroll(true)
    setSelectedFiles([])
    setInput("")
  }, [conversationId, setOptimisticMessages, setNewMessageCount, setShouldAutoScroll])

  // Khi load xong messages → scroll instant xuống bottom (chỉ trigger 1 lần khi loading -> false)
  useEffect(() => {
    if (!loading && displayMessages.length > 0) {
      requestAnimationFrame(() => {
        scrollToBottomInstant()
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, scrollToBottomInstant])

  // Handle file selection
  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return
    setSelectedFiles((prev) => [...prev, ...Array.from(files)])
  }, [])

  const handleRemoveFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
  }, [])

  // Handle send
  const handleSendClick = useCallback(async () => {
    if (input.trim()) {
      setShouldAutoScroll(true) // Set trước khi send để đảm bảo scroll
      await sendMessage(input.trim())
      setInput("")
      // Scroll ngay sau khi add optimistic message
      requestAnimationFrame(() => {
        scrollToBottom()
      })
    }
    setSelectedFiles([])
  }, [input, sendMessage, setShouldAutoScroll, scrollToBottom])

  return (
    <div className="h-[calc(100%-60px)] flex flex-col bg-slate-100 relative">
      {/* Messages list */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-4"
      >
        {loading ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Đang tải tin nhắn...
          </div>
        ) : displayMessages.length === 0 ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
            Không tìm thấy tin nhắn
          </div>
        ) : (
          groupedMessages.map((msg) => (
            <ChatMessageItem
              key={msg.tempId || msg.id}
              message={msg}
              status={msg.status}
              showTimestamp={msg.showTimestamp}
              showDateSeparator={msg.showDateSeparator}
              dateSeparatorText={msg.dateSeparatorText}
              isFirstInGroup={msg.isFirstInGroup}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating scroll to bottom button */}
      {newMessageCount > 0 && (
        <div className="absolute bottom-30 left-1/2 transform -translate-x-1/2 z-10 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <button
            type="button"
            tabIndex={-1}
            onClick={scrollToBottom}
            className="outline-none flex items-center justify-center gap-2 w-11 h-11 bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-110 active:scale-95 font-medium"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Input section */}
      <ChatInputSection
        input={input}
        setInput={setInput}
        sending={sending}
        onSend={handleSendClick}
        onFileSelect={handleFileSelect}
        selectedFiles={selectedFiles}
        onRemoveFile={handleRemoveFile}
        pageId={pageId}
        pageName={pageName}
        channelId={channelId}
      />
    </div>
  )
}
