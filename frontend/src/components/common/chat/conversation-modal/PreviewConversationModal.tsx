"use client"

import { ChatInputSection } from "@/components/common/chat/chat-section/ChatInputSection"
import ChatMessageItem from "@/components/common/chat/chat-section/message-render/ChatMessageItem"
import {
  getMessageUniqueKey,
  groupMessagesByTime,
} from "@/components/common/chat/chat-section/message-render/messageUtils"
import Modal from "@/components/common/modal/Modal"
import type { Channel } from "@/features/channel/types"
import type { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import type { FacebookMessage } from "@/features/conversation/dtos"
import { getInboxPreview } from "@/features/conversation/services/conversation.service"
import type { FacebookConversation } from "@/features/conversation/types"
import { useMessagesInfiniteQuery } from "@/hooks/queries/useMessagesQuery"
import type { MessageWithStatus } from "@/hooks/useSendMessage"
import { MessageType } from "@/lib/shared/enums/message.enum"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { LuLoader as Loader } from "react-icons/lu"
import { sendMessage } from "@/features/conversation/services"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

interface PreviewConversationModalProps {
  isOpen: boolean
  onClose: () => void
  psid: string
  channelId: string
  commentId: string
  channelMetadata?: Record<string, Channel>
  canReply?: boolean
}

export default function PreviewConversationModal({
  isOpen,
  onClose,
  psid,
  channelId,
  commentId,
  channelMetadata,
  canReply = true,
}: PreviewConversationModalProps) {
  const [inboxConversation, setInboxConversation] = useState<FacebookConversation | null>(null)
  const [loading, setLoading] = useState(false)
  const [input, setInput] = useState("")
  const [selectedAttachments, setSelectedAttachments] = useState<Array<MessageAttachment>>([])
  const [threadId, setThreadId] = useState<string | undefined>(undefined)
  const [sending, setSending] = useState(false)
  const [optimisticMessages, setOptimisticMessages] = useState<MessageWithStatus[]>([])
  const { currentUser } = useAuthStore()

  // Fetch messages với infinite scroll
  const {
    data: messagesData,
    isLoading: messagesLoading,
  } = useMessagesInfiniteQuery(inboxConversation?.id)

  // Merge all pages của messages
  const messages = useMemo(() => {
    if (!messagesData?.pages) return []

    // Reverse pages: oldest first, newest last
    const reversedPages = [...messagesData.pages].reverse()

    // Flatten - giờ messages sẽ theo thứ tự cũ → mới
    const allMessages = reversedPages.flatMap((page) => page.messages)

    // Deduplicate by ID
    const seenIds = new Set<string>()
    const uniqueMessages: FacebookMessage[] = []

    for (const msg of allMessages) {
      if (!msg.id) continue
      if (!seenIds.has(msg.id)) {
        seenIds.add(msg.id)
        uniqueMessages.push(msg)
      }
    }

    return uniqueMessages
  }, [messagesData])

  // Merge messages với optimistic messages riêng của modal (không share với context)
  const displayMessages = useMemo<MessageWithStatus[]>(() => {
    // Loại bỏ optimistic messages đã có trong real messages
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

  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Lấy inbox preview khi mở modal (optional - không bắt buộc)
  useEffect(() => {
    if (isOpen && psid && channelId) {
      setLoading(true)
      getInboxPreview(psid, channelId)
        .then((conv) => {
          setInboxConversation(conv)
        })
        .catch((error) => {
          console.error("Failed to get inbox preview:", error)
          // Không set error, vẫn cho phép nhắn tin
        })
        .finally(() => {
          setLoading(false)
        })
    }
  }, [isOpen, psid, channelId])

  // Reset state khi đóng modal
  useEffect(() => {
    if (!isOpen) {
      setInput("")
      setSelectedAttachments([])
      setThreadId(undefined)
      setInboxConversation(null)
      setOptimisticMessages([]) // Clear optimistic messages khi đóng modal
      setSending(false)
    }
  }, [isOpen])

  // Scroll to bottom khi có messages mới
  useEffect(() => {
    if (messagesEndRef.current && messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight
    }
  }, [displayMessages.length])

  // Custom handleSend cho modal - không dùng useSendMessage để tránh share optimistic với context
  const handleSend = useCallback(
    async (
      messageText?: string,
      attachments?: Array<MessageAttachment>,
      replyId?: string,
      replyMessageId?: string,
      commentId?: string,
    ) => {
      // Validate: phải có message hoặc attachments
      if (
        ((!messageText || !messageText.trim()) && (!attachments || attachments.length === 0)) ||
        sending ||
        !psid ||
        !channelId ||
        !currentUser
      )
        return

      const tempId = `temp-${Date.now()}`

      // Create optimistic message
      const optimisticMessage: MessageWithStatus = {
        id: "-1",
        tempId,
        conversationId: inboxConversation?.conversationId || "",
        message: messageText || "",
        senderPsid: psid,
        direction: "outbound",
        sentAt: new Date().toISOString(),
        status: "sending",
        messageType: MessageType.MESSAGE,
        internalUser: {
          id: currentUser ? String(currentUser.id) : "",
          username: currentUser?.username,
          fullName: currentUser?.fullName,
        },
      }

      // Add optimistic message vào state riêng của modal
      setOptimisticMessages((prev) => [...prev, optimisticMessage])
      setSending(true)

      try {
        const response = await sendMessage({
          provider: "facebook",
          psid,
          channelId,
          message: messageText,
          attachments,
          replyId,
          replyMessageId,
          commentId,
        })

        if (response.success) {
          // Đánh dấu sent - real message sẽ arrive từ socket
          setOptimisticMessages((prev) =>
            prev.map((msg) => (msg.tempId === tempId ? { ...msg, status: "sent" } : msg)),
          )
        } else {
          setOptimisticMessages((prev) =>
            prev.map((msg) =>
              msg.tempId === tempId
                ? { ...msg, status: "failed", errorMessage: "Gửi tin nhắn thất bại" }
                : msg,
            ),
          )
        }
      } catch (error: any) {
        const errorMsg = error.message || "Lỗi không xác định"
        setOptimisticMessages((prev) =>
          prev.map((msg) =>
            msg.tempId === tempId ? { ...msg, status: "failed", errorMessage: errorMsg } : msg,
          ),
        )
      } finally {
        setSending(false)
      }
    },
    [sending, psid, channelId, currentUser, inboxConversation?.conversationId],
  )

  const handleSendClick = useCallback(async () => {
    if (sending || (!input.trim() && selectedAttachments.length === 0)) return

    // Gửi tin nhắn với comment_id chỉ khi canReply === true (chưa có inbox conversation)
    // Nếu canReply === false (đã có inbox conversation), không gửi commentId
    await handleSend(
      input.trim() || undefined,
      selectedAttachments.length > 0 ? selectedAttachments : undefined,
      undefined, // replyId
      undefined, // replyMessageId
      canReply ? commentId : undefined, // commentId - chỉ gửi khi canReply === true
    )

    // TODO: khi backend trả về thread_id, có thể setThreadId ở đây

    // Clear input sau khi gửi
    setInput("")
    setSelectedAttachments([])
  }, [sending, input, selectedAttachments, handleSend, canReply, commentId])

  const handleAttachmentsSelected = useCallback((attachments: Array<MessageAttachment>) => {
    setSelectedAttachments(attachments)
  }, [])

  const handleRemoveAttachment = useCallback((index: number) => {
    setSelectedAttachments((prev) => prev.filter((_, i) => i !== index))
  }, [])

  return (
    <Modal title="Nhắn tin riêng" isOpen={isOpen} onClose={onClose}>
      <div className="min-h-[70vh] min-w-[60vw] flex flex-col">
        <div className="flex flex-col flex-1">
          {/* Messages area - hiển thị messages giống ChatMessage */}
          <div
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto mb-4 p-4 bg-slate-100 custom-scrollbar"
          >
            {loading || messagesLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader className="w-6 h-6 animate-spin text-blue-600" />
              </div>
            ) : displayMessages.length === 0 ? (
              <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold">
                {inboxConversation
                  ? `Nhắn tin riêng với ${inboxConversation.userName || psid}`
                  : "Bắt đầu cuộc trò chuyện mới"}
              </div>
            ) : (
              <div className="space-y-2">
                {groupedMessages.map((msg, index) => {
                  const uniqueKey = getMessageUniqueKey(msg, index)

                  // Lấy accessToken từ channelMetadata
                  const currentChannel =
                    channelId && channelMetadata ? channelMetadata[channelId] : undefined
                  const accessToken = currentChannel?.accountChannels?.[0]?.accessToken

                  return (
                    <ChatMessageItem
                      key={uniqueKey}
                      message={msg}
                      status={msg.status}
                      errorMessage={msg.errorMessage}
                      showDateSeparator={msg.showDateSeparator}
                      dateSeparatorText={msg.dateSeparatorText}
                      isFirstInGroup={msg.isFirstInGroup}
                      profilePictureUrl={inboxConversation?.profilePictureUrl}
                      accessToken={accessToken}
                      variant="modal"
                    />
                  )
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Chat input - luôn hiển thị, cho phép nhắn tin ngay cả khi chưa có conversation */}
          <ChatInputSection
            input={input}
            setInput={setInput}
            sending={sending}
            onSend={handleSendClick}
            onAttachmentsSelected={handleAttachmentsSelected}
            selectedAttachments={selectedAttachments}
            onRemoveAttachment={handleRemoveAttachment}
            templateAttachments={[]}
            templateMessages={[]}
            currentMessageIndex={0}
            onTemplateSelect={() => {}}
            onTemplateClear={() => {}}
            onTemplateNext={() => {}}
            onTemplatePrev={() => {}}
            channelId={channelId}
            channelMetadata={channelMetadata}
          />
        </div>
      </div>
    </Modal>
  )
}


