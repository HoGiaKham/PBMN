"use client"

import { ChatInputSection } from "@/components/common/chat/ChatInputSection"
import ChatMessageItem from "@/components/common/chat/message-render/ChatMessageItem"
import { groupMessagesByTime } from "@/components/common/chat/message-render/messageUtils"
import { useChatPageContext, useSelectedConversation } from "@/context/ChatPageContext"
import { useMessageContext } from "@/context/MessageContext"
import { assignTag, unassignTag, type Tag } from "@/features/conversation-tags"
import { FacebookMessage, MessageType } from "@/features/facebook/dto"
import { useChatScroll } from "@/hooks/useChatScroll"
import { MessageWithStatus, useSendMessage } from "@/hooks/useSendMessage"
import { LuArrowDown as ArrowDown, LuX as X } from "react-icons/lu"
import { useCallback, useEffect, useMemo, useState } from "react"
import ConversationTagsSelector from "../conversation-tag/ConversationTagsSelector"
import { FiAlertCircle } from "react-icons/fi"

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
  const [assignedTags, setAssignedTags] = useState<Tag[]>([])

  // Use shared message context
  const { optimisticMessages, clearOptimisticMessages, onOptimisticRemove } = useMessageContext()

  // Chat page context for tags
  const { updateConversationWithTags, allTags } = useChatPageContext()

  // Merge messages - loại bỏ optimistic messages đã có trong real messages
  const displayMessages = useMemo<MessageWithStatus[]>(() => {
    // Chỉ giữ optimistic messages chưa match với real messages
    const pendingOptimistic = optimisticMessages.filter((opt) => {
      // Check xem có real message nào match không (trong window 10s)
      for (const msg of messages) {
        const timeDiff = Math.abs(new Date(msg.sentAt).getTime() - new Date(opt.sentAt).getTime())
        const isSameDirection = msg.direction === opt.direction
        const isWithinTimeWindow = timeDiff < 10000

        if (!isSameDirection || !isWithinTimeWindow) continue

        // Match text messages
        if (opt.message && msg.message === opt.message) {
          return false // Đã có real message, bỏ optimistic
        }

        // Match template messages (receipt, button templates, etc.)
        if (
          opt.messageType &&
          opt.messageType === msg.messageType &&
          opt.messageType !== MessageType.MESSAGE
        ) {
          return false // Đã có real message với cùng messageType, bỏ optimistic
        }
      }
      return true // Chưa có real message, giữ optimistic
    })

    return [...messages, ...pendingOptimistic]
  }, [messages, optimisticMessages])

  // Group messages - memo
  const groupedMessages = useMemo(() => groupMessagesByTime(displayMessages), [displayMessages])

  // Check if có message failed
  const failedMessages = useMemo(
    () => optimisticMessages.filter((msg): msg is MessageWithStatus => msg.status === "failed"),
    [optimisticMessages],
  )

  const { conversation } = useSelectedConversation()

  // Load tags khi conversation thay đổi
  useEffect(() => {
    if (conversation?.tags) {
      setAssignedTags(conversation.tags)
    } else {
      setAssignedTags([])
    }
  }, [conversation?.id, conversation?.tags])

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
  })

  // Clear state NGAY LẬP TỨC khi đổi conversation
  useEffect(() => {
    clearOptimisticMessages()
    setNewMessageCount(0)
    setShouldAutoScroll(true)
    setSelectedFiles([])
    setInput("")
    setShowErrorNotification(true)
  }, [conversationId, clearOptimisticMessages, setNewMessageCount, setShouldAutoScroll])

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

  // Auto-cleanup optimistic messages khi real message arrive
  useEffect(() => {
    if (messages.length === 0 || optimisticMessages.length === 0) return

    // Remove optimistic messages đã match với real messages
    optimisticMessages.forEach((opt) => {
      const hasRealMatch = messages.some((msg) => {
        const timeDiff = Math.abs(new Date(msg.sentAt).getTime() - new Date(opt.sentAt).getTime())
        const isSameDirection = msg.direction === opt.direction
        const isWithinTimeWindow = timeDiff < 10000

        if (!isSameDirection || !isWithinTimeWindow) return false

        // Match text messages
        if (opt.message && msg.message === opt.message) return true

        // Match template messages (receipt, button templates, etc.)
        if (
          opt.messageType &&
          opt.messageType === msg.messageType &&
          opt.messageType !== MessageType.MESSAGE
        )
          return true

        return false
      })

      if (hasRealMatch && opt.status === "sent") {
        // Chỉ remove sau khi đã sent (tránh remove khi đang sending)
        onOptimisticRemove(opt.tempId!)
      }
    })
  }, [messages, optimisticMessages, onOptimisticRemove])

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

  // Handlers cho Tags
  const handleAssignTag = useCallback(
    async (tagId: number) => {
      if (!conversation?.id) return

      try {
        const assignedTag = await assignTag({
          conversationId: conversation.id,
          tagId,
        })
        // Cập nhật state local ngay lập tức
        const newTags = [...assignedTags, assignedTag]
        setAssignedTags(newTags)

        // Update conversation trong context
        updateConversationWithTags({ ...conversation, tags: newTags })
      } catch (error: any) {
        console.error("Failed to assign tag:", error)
        alert(error.message || "Không thể gắn tag")
      }
    },
    [conversation, assignedTags, updateConversationWithTags],
  )

  const handleUnassignTag = useCallback(
    async (tagId: number) => {
      if (!conversation?.id) return

      try {
        await unassignTag(conversation.id, tagId)
        const newTags = assignedTags.filter((t: Tag) => t.id !== tagId)
        setAssignedTags(newTags)

        // Update conversation trong context
        updateConversationWithTags({ ...conversation, tags: newTags })
      } catch (error) {
        console.error("Failed to unassign tag:", error)
        alert("Không thể gỡ tag")
      }
    },
    [conversation, assignedTags, updateConversationWithTags],
  )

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
              key={msg.tempId || `msg-${msg.id}`}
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
          <div className="bg-danger-bg text-danger px-2 py-2 rounded-df border">
            <div className="flex items-center gap-2">
              <FiAlertCircle size={15} />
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

      <div className="relative p-4 pt-0 mt-8">
        <ConversationTagsSelector
          allTags={allTags}
          assignedTags={assignedTags}
          onAssignTag={handleAssignTag}
          onUnassignTag={handleUnassignTag}
        />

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
    </div>
  )
}
