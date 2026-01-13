"use client"

import { ChatInputSection } from "@/components/common/chat/chat-section/ChatInputSection"
import ChatMessageItem from "@/components/common/chat/chat-section/message-render/ChatMessageItem"
import ChatCommentItem from "@/components/common/chat/chat-section/message-render/ChatCommentItem"
import { ChatPostDetail } from "@/components/common/chat/chat-section/message-render/ChatPostDetail"
import {
  groupMessagesByTime,
  getMessageUniqueKey,
} from "@/components/common/chat/chat-section/message-render/messageUtils"
import MessageSkeleton from "@/components/common/chat/chat-section/MessageSkeleton"
import { useConversationsContext } from "@/context/ConversationsContext"
import { useMessageContext } from "@/context/MessageContext"
import type { Channel } from "@/features/channel/types"
import { sendMessage } from "@/features/conversation"
import type {
  MessageAttachment,
  TemplateMessage,
} from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import type { FacebookMessage } from "@/features/conversation/dtos"
import { useMessagesInfiniteQuery } from "@/hooks/queries/useMessagesQuery"
import { useChatScroll } from "@/hooks/useChatScroll"
import { type MessageWithStatus, useSendMessage } from "@/hooks/useSendMessage"
import { useFacebookPostForComment } from "@/hooks/useFacebookPostForComment"
import { MessageType } from "@/lib/shared/enums/message.enum"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { FiAlertCircle } from "react-icons/fi"
import { LuArrowDown as ArrowDown, LuLoader as Loader, LuX as X } from "react-icons/lu"

interface ChatMessagesProps {
  conversationId?: string
  channelId?: string
  psid?: string
  channelMetadata?: Record<string, Channel>
}

export default function ChatMessage({
  conversationId,
  psid,
  channelId,
  channelMetadata,
}: ChatMessagesProps) {
  const [input, setInput] = useState("")
  const [selectedAttachments, setSelectedAttachments] = useState<Array<MessageAttachment>>([])
  const [showErrorNotification, setShowErrorNotification] = useState(true)

  // Template messages state - lưu tất cả messages, mỗi message có thể edit được
  const [templateMessages, setTemplateMessages] = useState<TemplateMessage[]>([])
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0)

  // Reply message state - lưu tin nhắn đang được reply
  const [replyMessage, setReplyMessage] = useState<FacebookMessage | null>(null)

  const loadMoreTriggerRef = useRef<HTMLDivElement>(null)
  const lastMessageIdRef = useRef<string | undefined>(undefined)
  const isFirstLoadRef = useRef<boolean>(true)
  const isFetchingRef = useRef<boolean>(false)
  const hasNextPageRef = useRef<boolean>(false)
  const scrollHeightBeforeLoadRef = useRef<number>(0)
  const scrollTopBeforeLoadRef = useRef<number>(0)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const justLoadedMoreRef = useRef<boolean>(false)

  // Fetch messages với infinite scroll
  const {
    data: messagesData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: loading,
  } = useMessagesInfiniteQuery(conversationId)

  // Merge all pages của messages
  // Pages order: [newest page, older page, oldest page]
  // Mỗi page có messages theo thứ tự: cũ → mới (backend đã reverse)
  // Cần reverse pages để có: [oldest page, older page, newest page]
  // Sau đó flatten để có messages theo đúng thứ tự: cũ nhất → mới nhất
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
      if (!msg.id) {
        console.warn("Message without ID detected:", msg)
        continue
      }

      if (!seenIds.has(msg.id)) {
        seenIds.add(msg.id)
        uniqueMessages.push(msg)
      }
    }

    return uniqueMessages
  }, [messagesData])

  // Use shared message context
  const { optimisticMessages, clearOptimisticMessages, onOptimisticRemove, setSending } =
    useMessageContext()

  const { selectedConversation } = useConversationsContext()

  // Fetch post detail cho comment conversations
  const { data: postDetail, isLoading: isLoadingPost } = useFacebookPostForComment({
    conversation: selectedConversation || ({} as any),
    channelMetadata,
  })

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
  } = useChatScroll(displayMessages.length, loading, isFetchingNextPage, justLoadedMoreRef.current)

  // Hook: Send message
  const { sending, handleSend } = useSendMessage({
    conversationId,
    channelId,
    psid,
  })

  // Clear state NGAY LẬP TỨC khi đổi conversation
  useEffect(() => {
    clearOptimisticMessages()
    setNewMessageCount(0)
    setShouldAutoScroll(true)
    setSelectedAttachments([])
    setInput("")
    setTemplateMessages([])
    setCurrentMessageIndex(0)
    setReplyMessage(null)
    setShowErrorNotification(true)
    isFirstLoadRef.current = true
    lastMessageIdRef.current = undefined
    isFetchingRef.current = false
    hasNextPageRef.current = false
    scrollHeightBeforeLoadRef.current = 0
    scrollTopBeforeLoadRef.current = 0
    justLoadedMoreRef.current = false

    // Cleanup observer
    if (observerRef.current) {
      observerRef.current.disconnect()
      observerRef.current = null
    }
  }, [conversationId, clearOptimisticMessages, setNewMessageCount, setShouldAutoScroll])

  // Show error notification khi có message failed
  useEffect(() => {
    if (failedMessages.length > 0) {
      setShowErrorNotification(true)
    }
  }, [failedMessages.length])

  // Scroll xuống bottom CHỈ khi:
  // 1. Lần đầu load conversation (isFirstLoadRef = true)
  // 2. Có tin nhắn mới VÀ user đang ở gần cuối (shouldAutoScroll = true)
  useEffect(() => {
    if (loading || messages.length === 0) return

    const lastMessage = messages[messages.length - 1]
    const currentLastMessageId = lastMessage?.id
    const previousLastMessageId = lastMessageIdRef.current

    // Lần đầu load conversation - LUÔN scroll xuống bottom
    if (isFirstLoadRef.current) {
      scrollToBottomInstant()
      isFirstLoadRef.current = false
      lastMessageIdRef.current = currentLastMessageId
      return
    }

    // Có tin nhắn mới (ID message cuối cùng thay đổi)
    // NHƯNG chỉ scroll nếu đang load more hoặc đang scroll gần cuối
    if (currentLastMessageId !== previousLastMessageId) {
      lastMessageIdRef.current = currentLastMessageId
      // NOTE: Logic scroll cho tin nhắn mới được handle bởi useChatScroll
      // Hook đó sẽ check shouldAutoScroll và chỉ scroll khi user ở gần cuối
    }
  }, [loading, messages, scrollToBottomInstant])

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

  // Restore scroll position SAU KHI load xong và render
  useEffect(() => {
    // Chỉ restore nếu vừa fetch xong (isFetchingNextPage chuyển từ true → false)
    if (!isFetchingNextPage && isFetchingRef.current && scrollHeightBeforeLoadRef.current > 0) {
      const container = messagesContainerRef.current
      if (container) {
        // Set flag để block auto-scroll từ useChatScroll
        justLoadedMoreRef.current = true

        // Tính scroll position mới để giữ nguyên vị trí user đang xem
        const heightDiff = container.scrollHeight - scrollHeightBeforeLoadRef.current
        const newScrollTop = scrollTopBeforeLoadRef.current + heightDiff

        // Restore scroll position (instant, no animation)
        setTimeout(() => {
          container.scrollTop = newScrollTop

          // Reset justLoadedMore sau 200ms để cho phép auto-scroll cho tin nhắn mới
          setTimeout(() => {
            justLoadedMoreRef.current = false
          }, 200)
        }, 0)

        // Reset refs
        scrollHeightBeforeLoadRef.current = 0
        scrollTopBeforeLoadRef.current = 0
      }
    }

    // Update fetching ref
    isFetchingRef.current = isFetchingNextPage
    hasNextPageRef.current = hasNextPage || false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFetchingNextPage, hasNextPage])

  // Intersection Observer để detect scroll lên đầu và load more
  useEffect(() => {
    const element = loadMoreTriggerRef.current
    const container = messagesContainerRef.current

    // Cleanup observer cũ nếu có
    if (observerRef.current) {
      observerRef.current.disconnect()
      observerRef.current = null
    }

    // Chỉ setup khi có element (hasNextPage = true)
    if (!element || !container) {
      return
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]

        // Triple check với refs để tránh race conditions
        if (entry.isIntersecting && !isFetchingRef.current && hasNextPageRef.current) {
          const containerElement = messagesContainerRef.current
          if (!containerElement) return

          // Lưu scroll position TRƯỚC KHI fetch
          scrollHeightBeforeLoadRef.current = containerElement.scrollHeight
          scrollTopBeforeLoadRef.current = containerElement.scrollTop

          // Set flag để block duplicate calls
          isFetchingRef.current = true

          // Trigger fetch
          fetchNextPage()
        }
      },
      {
        root: container,
        threshold: 0,
        rootMargin: "150px",
      },
    )

    observerRef.current.observe(element)

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect()
        observerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchNextPage, hasNextPage]) // Re-setup khi hasNextPage thay đổi (element mount/unmount)

  // Handle attachments selection (from ChatFileSelector - MessageAttachment format)
  const handleAttachmentsSelected = useCallback(
    (attachments: Array<MessageAttachment>) => {
      // Nếu đang có template messages, thêm file vào template message hiện tại
      if (templateMessages.length > 0) {
        const updatedTemplateMessages = [...templateMessages]
        const currentMsg = updatedTemplateMessages[currentMessageIndex]

        if (currentMsg) {
          // Merge attachments vào template message hiện tại
          updatedTemplateMessages[currentMessageIndex] = {
            ...currentMsg,
            attachments: [...(currentMsg.attachments || []), ...attachments],
          }
          setTemplateMessages(updatedTemplateMessages)
        }
      } else {
        // Không có template → thêm vào selectedAttachments như bình thường
        setSelectedAttachments((prev) => [...prev, ...attachments])
      }
    },
    [templateMessages, currentMessageIndex],
  )

  const handleRemoveAttachment = useCallback(
    (index: number) => {
      // Nếu đang có template messages, xóa attachment từ template message hiện tại
      if (templateMessages.length > 0) {
        const updatedTemplateMessages = [...templateMessages]
        const currentMsg = updatedTemplateMessages[currentMessageIndex]

        if (currentMsg?.attachments) {
          updatedTemplateMessages[currentMessageIndex] = {
            ...currentMsg,
            attachments: currentMsg.attachments.filter((_, i) => i !== index),
          }
          setTemplateMessages(updatedTemplateMessages)
        }
      } else {
        // Không có template → xóa từ selectedAttachments như bình thường
        setSelectedAttachments((prev) => prev.filter((_, i) => i !== index))
      }
    },
    [templateMessages, currentMessageIndex],
  )

  // Update text của template message hiện tại
  const handleTemplateTextChange = useCallback(
    (newText: string) => {
      setTemplateMessages((prev) => {
        const updated = [...prev]
        if (updated[currentMessageIndex]) {
          updated[currentMessageIndex] = {
            ...updated[currentMessageIndex],
            text: newText,
          }
        }
        return updated
      })
    },
    [currentMessageIndex],
  )

  // Remove attachment từ template message hiện tại
  const handleRemoveTemplateAttachment = useCallback(
    (attachmentIndex: number) => {
      setTemplateMessages((prev) => {
        const updated = [...prev]
        if (updated[currentMessageIndex]?.attachments) {
          updated[currentMessageIndex] = {
            ...updated[currentMessageIndex],
            attachments: updated[currentMessageIndex].attachments.filter(
              (_: any, i: number) => i !== attachmentIndex,
            ),
          }
        }
        return updated
      })
    },
    [currentMessageIndex],
  )

  // Handle send
  const handleSendClick = useCallback(async () => {
    setShouldAutoScroll(true) // Đảm bảo sẽ scroll khi message được add

    // Check if user is blocked
    if (selectedConversation?.isBlocked) {
      console.warn("Không thể gửi tin nhắn cho người dùng đã bị chặn")
      return
    }

    // Check conversationType - chỉ cho phép gửi message vào inbox, không cho phép vào comment
    if (selectedConversation?.conversationType === "comment") {
      console.warn("Không thể gửi tin nhắn vào conversation loại comment")
      // Có thể hiển thị toast/notification cho user ở đây
      return
    }

    // Nếu có template messages, gửi TẤT CẢ messages trong template (đã edit và có thể đã thêm file)
    if (templateMessages.length > 0) {
      if (!psid || !conversationId || !channelId || sending) return

      // Set sending state để hiển thị loading
      setSending(true)

      try {
        // Lưu snapshot của templateMessages để tránh index thay đổi khi remove
        const messagesSnapshot = [...templateMessages]
        // Lưu replyId nếu có
        const currentReplyId = replyMessage?.id || replyMessage?.messageId

        // Gửi từng message và remove ngay khi gửi thành công
        for (let i = 0; i < messagesSnapshot.length; i++) {
          const templateMsg = messagesSnapshot[i]
          const msgAttachments = templateMsg.attachments || []

          // Chỉ gửi nếu message có text hoặc attachments
          if ((templateMsg.text && templateMsg.text.trim()) || msgAttachments.length > 0) {
            try {
              // Gọi API trực tiếp để có response để check success
              const response = await sendMessage({
                provider: "facebook",
                psid,
                // conversationId,
                channelId,
                message: templateMsg.text?.trim() || undefined,
                attachments: msgAttachments.length > 0 ? msgAttachments : undefined,
                replyId: currentReplyId, // Internal message ID
                replyMessageId: replyMessage?.messageId, // Facebook message ID (mid)
              })

              // Nếu gửi thành công, remove message khỏi templateMessages ngay lập tức
              if (response.success) {
                setTemplateMessages((prev) => {
                  // Tìm và remove message đã gửi thành công (dựa trên content để match)
                  const updated = prev.filter((msg) => {
                    // So sánh text và attachments để tìm message tương ứng
                    const msgText = msg.text?.trim() || ""
                    const msgAtts = JSON.stringify(msg.attachments || [])
                    const templateText = templateMsg.text?.trim() || ""
                    const templateAtts = JSON.stringify(msgAttachments)

                    // Nếu message có id, dùng id để so sánh (chính xác hơn)
                    if (msg.id && templateMsg.id) {
                      return msg.id !== templateMsg.id
                    }

                    // Fallback: so sánh content
                    return !(msgText === templateText && msgAtts === templateAtts)
                  })

                  // Nếu đã remove hết messages, reset currentMessageIndex và clear input
                  if (updated.length === 0) {
                    setCurrentMessageIndex(0)
                    setSelectedAttachments([])
                    setInput("")
                    setReplyMessage(null) // Clear reply khi gửi xong
                  } else {
                    // Nếu currentMessageIndex vượt quá, set về message cuối cùng
                    setCurrentMessageIndex((prevIdx) =>
                      prevIdx >= updated.length ? updated.length - 1 : prevIdx,
                    )
                  }

                  return updated
                })
              } else {
                // Nếu gửi thất bại, giữ lại message để user có thể retry
                console.error("Gửi message thất bại:", response.message)
              }
            } catch (error: any) {
              // Nếu có lỗi, giữ lại message để user có thể retry
              console.error("Lỗi khi gửi message:", error)
            }

            // Delay nhỏ để tránh Facebook rate limit (chỉ giữa các message)
            if (i < messagesSnapshot.length - 1) {
              await new Promise((resolve) => setTimeout(resolve, 300))
            }
          }
        }
      } finally {
        // Clear sending state khi xong
        setSending(false)
      }

      return
    }

    // Gửi message thông thường (không có template)
    if (!input.trim() && selectedAttachments.length === 0) return

    // Lưu replyId và replyMessageId nếu có
    const currentReplyId = replyMessage?.id || replyMessage?.messageId
    const currentReplyMessageId = replyMessage?.messageId

    await handleSend(
      input.trim() || undefined,
      selectedAttachments,
      currentReplyId,
      currentReplyMessageId,
    )
    setInput("")
    setSelectedAttachments([])
    setReplyMessage(null) // Clear reply sau khi gửi
  }, [
    input,
    selectedAttachments,
    templateMessages,
    replyMessage,
    psid,
    conversationId,
    channelId,
    sending,
    handleSend,
    setSending,
    setShouldAutoScroll,
    selectedConversation,
  ])

  return (
    <div className="h-[calc(100%-68px)] flex flex-col bg-slate-100 relative">
      {/* Messages list */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 p-2 sm:p-3 xl:p-4 overflow-y-auto custom-scrollbar space-y-2"
      >
        {loading ? (
          <div className="presence-fade presence-fade--enter">
            <MessageSkeleton />
          </div>
        ) : displayMessages.length === 0 ? (
          <div className="text-slate-700 text-[1rem] text-center mt-10 font-semibold presence-fade presence-fade--enter">
            Không tìm thấy tin nhắn
          </div>
        ) : (
          <div className="space-y-2 presence-fade presence-fade--enter">
            {/* Load more trigger - đặt ở đầu để trigger khi scroll lên */}
            {hasNextPage && (
              <div ref={loadMoreTriggerRef} className="flex items-center justify-center py-3">
                {isFetchingNextPage ? (
                  <div className="flex items-center">
                    <Loader className="w-4 h-4 animate-spin text-slate-500" />
                    <span className="ml-2 text-xs text-slate-500">Đang tải thêm tin nhắn...</span>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">Scroll lên để tải tin nhắn cũ hơn</div>
                )}
              </div>
            )}

            {/* Render post detail cho comment conversations - ở đầu cuộc hội thoại, bên trái */}
            {selectedConversation?.conversationType === "comment" && (
              <ChatPostDetail postDetail={postDetail} isLoading={isLoadingPost} />
            )}

            {groupedMessages.map((msg, index) => {
              const uniqueKey = getMessageUniqueKey(msg, index)

              // Lấy accessToken từ channelMetadata
              const currentChannel =
                channelId && channelMetadata ? channelMetadata[channelId] : undefined
              const accessToken = currentChannel?.accountChannels?.[0]?.accessToken

              // Sử dụng ChatCommentItem nếu conversationType === "comment"
              const isCommentConversation = selectedConversation?.conversationType === "comment"

              if (isCommentConversation) {
                return (
                  <ChatCommentItem
                    key={uniqueKey}
                    message={msg}
                    status={msg.status}
                    errorMessage={msg.errorMessage}
                    showDateSeparator={msg.showDateSeparator}
                    dateSeparatorText={msg.dateSeparatorText}
                    isFirstInGroup={msg.isFirstInGroup}
                    profilePictureUrl={selectedConversation?.profilePictureUrl}
                    accessToken={accessToken}
                    channelId={channelId}
                    postId={selectedConversation?.conversationId}
                    channelMetadata={channelMetadata}
                    canReply={msg.canReply}
                  />
                )
              }

              return (
                <ChatMessageItem
                  key={uniqueKey}
                  message={msg}
                  status={msg.status}
                  errorMessage={msg.errorMessage}
                  showDateSeparator={msg.showDateSeparator}
                  dateSeparatorText={msg.dateSeparatorText}
                  isFirstInGroup={msg.isFirstInGroup}
                  profilePictureUrl={selectedConversation?.profilePictureUrl}
                  accessToken={accessToken}
                  onReplyClick={
                    msg.direction === "inbound" && !msg.tempId
                      ? () => setReplyMessage(msg)
                      : undefined
                  }
                />
              )
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Blocked user notification */}
      {selectedConversation?.isBlocked && (
        <div className="absolute top-4 left-4 right-4 mx-auto transform z-10 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-red-50 text-red-700 px-2 py-2 rounded-df border border-red-200">
            <div className="flex items-center gap-2">
              <FiAlertCircle size={15} />
              <div className="flex-1 min-w-0 flex gap-1">
                <span className="text-[0.775rem] font-semibold min-w-max">
                  Người dùng đã bị chặn:
                </span>
                <span className="text-[0.775rem] font-semibold line-clamp-1 flex-1">
                  Không thể gửi tin nhắn cho người dùng này
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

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
                className="outline-none rounded p-0.5 transition shrink-0"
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

      <ChatInputSection
        input={
          templateMessages.length > 0 ? templateMessages[currentMessageIndex]?.text || "" : input
        }
        setInput={templateMessages.length > 0 ? handleTemplateTextChange : setInput}
        sending={sending}
        onSend={handleSendClick}
        onAttachmentsSelected={handleAttachmentsSelected}
        selectedAttachments={selectedAttachments}
        onRemoveAttachment={handleRemoveAttachment}
        templateAttachments={
          templateMessages.length > 0
            ? templateMessages[currentMessageIndex]?.attachments || []
            : []
        }
        onRemoveTemplateAttachment={handleRemoveTemplateAttachment}
        templateMessages={templateMessages}
        currentMessageIndex={currentMessageIndex}
        onTemplateSelect={(messages) => {
          setTemplateMessages(messages)
          setCurrentMessageIndex(0)
          setInput("")
          // Clear selectedAttachments khi chọn template mới
          // User có thể bổ sung file mới sau khi template đã render
          setSelectedAttachments([])
        }}
        onTemplateClear={() => {
          setTemplateMessages([])
          setCurrentMessageIndex(0)
          setInput("")
        }}
        onTemplateNext={() =>
          setCurrentMessageIndex((prev) => Math.min(templateMessages.length - 1, prev + 1))
        }
        onTemplatePrev={() => setCurrentMessageIndex((prev) => Math.max(0, prev - 1))}
        replyMessage={replyMessage}
        onReplyCancel={() => setReplyMessage(null)}
        channelId={channelId}
        channelMetadata={channelMetadata}
        isBlocked={selectedConversation?.isBlocked}
      />
    </div>
  )
}
