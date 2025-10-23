"use client"

import { ChatInputSection } from "@/components/common/chat/ChatInputSection"
import ChatMessageItem from "@/components/common/chat/message-render/ChatMessageItem"
import { groupMessagesByTime } from "@/components/common/chat/message-render/messageUtils"
import { useSelectedConversation } from "@/context/ChatPageContext"
import { FacebookMessage } from "@/features/facebook/dto"
import { useChatScroll } from "@/hooks/useChatScroll"
import { useOptimisticMessages } from "@/hooks/useOptimisticMessages"
import { MessageWithStatus, useSendMessage } from "@/hooks/useSendMessage"
import { AlertCircle, ArrowDown, X } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"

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
  const [showErrorNotification, setShowErrorNotification] = useState(true)

  // Hook: Optimistic messages
  const { optimisticMessages, setOptimisticMessages } = useOptimisticMessages(messages)

  // Merge messages - memo để tránh recompute
  const displayMessages = useMemo<MessageWithStatus[]>(
    () => [...messages, ...optimisticMessages],
    [messages, optimisticMessages],
  )

  // Group messages - memo
  const groupedMessages = useMemo(() => groupMessagesByTime(displayMessages), [displayMessages])

  // Check if có message failed
  const failedMessages = useMemo(
    () => optimisticMessages.filter((msg): msg is MessageWithStatus => msg.status === "failed"),
    [optimisticMessages],
  )

  const { conversation } = useSelectedConversation()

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
      (tempId: string, status: "sending" | "sent" | "failed", errorMessage?: string) => {
        setOptimisticMessages((prev) =>
          prev.map((msg) => (msg.tempId === tempId ? { ...msg, status, errorMessage } : msg)),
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
    setShowErrorNotification(true)
  }, [conversationId, setOptimisticMessages, setNewMessageCount, setShouldAutoScroll])

  // Show error notification khi có message failed
  useEffect(() => {
    if (failedMessages.length > 0) {
      setShowErrorNotification(true)
    }
  }, [failedMessages.length])

  // Scroll instant khi load xong conversation đầu tiên
  useEffect(() => {
    if (!loading && messages.length > 0) {
      scrollToBottomInstant()
    }
  }, [loading, messages.length, scrollToBottomInstant])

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
    // Phải có message hoặc files
    if (!input.trim() && selectedFiles.length === 0) return

    setShouldAutoScroll(true) // Đảm bảo sẽ scroll khi message được add
    await sendMessage(input.trim() || undefined, selectedFiles)
    setInput("")
    setSelectedFiles([])
  }, [input, selectedFiles, sendMessage, setShouldAutoScroll])

  return (
    <div className="h-[calc(100%-68px)] flex flex-col bg-slate-100 relative">
      {/* Messages list */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-2"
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
              errorMessage={msg.errorMessage}
              showDateSeparator={msg.showDateSeparator}
              dateSeparatorText={msg.dateSeparatorText}
              isFirstInGroup={msg.isFirstInGroup}
              profilePicUrl={conversation?.profilePicUrl}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Error notification */}
      {failedMessages.length > 0 && showErrorNotification && (
        <div className="absolute top-4 left-4 right-4 mx-auto transform z-10 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-danger-bg text-danger px-3 py-2 rounded-df border">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <div className="flex-1 min-w-0 flex gap-1">
                <span className="text-[0.775rem] font-semibold min-w-max">
                  {failedMessages.length === 1
                    ? "Gửi tin nhắn thất bại:"
                    : `${failedMessages.length} tin nhắn gửi thất bại:`}
                </span>
                <span className="text-[0.775rem] font-semibold line-clamp-1 flex-1">
                  {failedMessages[0]?.errorMessage || "Lỗi không xác định"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowErrorNotification(false)}
                className="outline-none rounded p-0.5 transition flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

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
