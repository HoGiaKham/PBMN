"use client"

import { ChatFacebookProfilePicture } from "@/components/common/chat/chat-section/ChatFacebookProfilePicture"
import MessageAttachments from "@/components/common/chat/chat-section/message-render/MessageAttachments"
import ReceiptTemplate from "@/components/common/chat/chat-section/message-render/ReceiptTemplate"
import { type FacebookMessage } from "@/features/conversation/dtos"
import { useAttachmentsMetadataQuery } from "@/hooks/queries/useAttachmentsMetadataQuery"
import { MessageType } from "@/lib/shared/enums/message.enum"
import clsx from "clsx"
import { memo, useMemo } from "react"
import { FaReply } from "react-icons/fa"
import { FiAlertCircle } from "react-icons/fi"
import { LuLoader as Loader2, LuReply as Reply } from "react-icons/lu"
import { extractSystemMessageLink, formatChatMessageTime, isSystemMessage } from "./messageUtils"

interface ChatMessageItemProps {
  message: FacebookMessage
  status?: "sending" | "sent" | "failed"
  errorMessage?: string
  showDateSeparator?: boolean
  dateSeparatorText?: string
  isFirstInGroup?: boolean
  profilePictureUrl?: string
  accessToken?: string
  onReplyClick?: () => void
  variant?: "default" | "modal" // Variant để phân biệt styling
}

// Memo component để chỉ rerender khi props thay đổi
const ChatMessageItem = memo(
  function ChatMessageItem({
    message,
    status,
    errorMessage,
    showDateSeparator = false,
    dateSeparatorText,
    isFirstInGroup = true,
    profilePictureUrl,
    accessToken,
    onReplyClick,
    variant = "default",
  }: ChatMessageItemProps) {
    // Memoize các giá trị tính toán để tránh tính lại không cần thiết
    const hasText = useMemo(() => Boolean(message.message?.trim()), [message.message])
    const hasAttachments = useMemo(
      () => Boolean(message.attachments?.data?.length),
      [message.attachments?.data?.length],
    )
    const systemMessage = useMemo(() => isSystemMessage(message), [message])
    const isReceiptTemplate = useMemo(
      () => message.messageType === MessageType.RECEIPT_TEMPLATE,
      [message.messageType],
    )

    // Call API để lấy metadata của attachments theo messageId (với cache)
    // Chỉ call API khi không phải receipt template và có attachments
    const shouldFetchMetadata = useMemo(
      () => hasAttachments && !isReceiptTemplate,
      [hasAttachments, isReceiptTemplate],
    )
    const { data: attachmentsMetadata, isLoading: isLoadingMetadata } = useAttachmentsMetadataQuery(
      shouldFetchMetadata ? message.messageId : undefined,
      shouldFetchMetadata ? accessToken : undefined,
    )

    // Sử dụng attachmentsMetadata nếu có, fallback về message.attachments
    // Đối với receipt template, luôn dùng message.attachments
    const attachmentsToRender = useMemo(() => {
      if (isReceiptTemplate || !attachmentsMetadata || attachmentsMetadata.length === 0) {
        return message.attachments
      }
      return { data: attachmentsMetadata }
    }, [isReceiptTemplate, attachmentsMetadata, message.attachments])

    // ✅ Nếu là system message → render dạng thông báo giữa màn hình
    if (systemMessage && message.message) {
      const { text, link, linkText } = extractSystemMessageLink(message.message)

      return (
        <div className="w-full flex justify-center mt-2 mb-4">
          <div className="text-slate-500 text-[0.8rem] font-semibold italic bg-gray-100 px-3 py-1 rounded-full whitespace-pre-wrap">
            {text}{" "}
            {link && linkText && (
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 hover:underline cursor-pointer font-bold"
              >
                {linkText}
              </a>
            )}
          </div>
        </div>
      )
    }

    // ❌ Không có nội dung, bỏ qua
    if (!hasText && !hasAttachments) return null

    return (
      <div className="w-full">
        {/* Date Separator */}
        {showDateSeparator && dateSeparatorText && (
          <div className="flex items-center justify-center my-8 gap-4">
            <div className="h-[1px] w-full bg-slate-300" />
            <div className="min-w-max text-slate-500 text-[0.75rem] font-semibold">
              {dateSeparatorText}
            </div>
            <div className="h-[1px] w-full bg-slate-300" />
          </div>
        )}
        {/* Message Container */}
        <div
          className={clsx(
            "group/message",
            message.direction === "outbound" ? "flex gap-2 justify-end" : "flex flex-col",
          )}
        >
          {/* Inbound: Header với avatar, tên và time */}
          {message.direction === "inbound" && isFirstInGroup && (
            <div className={clsx(
              "flex items-center gap-2 mb-1",
              variant === "modal" ? "mt-2" : "mt-4"
            )}>
              <ChatFacebookProfilePicture
                src={profilePictureUrl}
                alt={message.senderName || "User"}
                size={variant === "modal" ? 20 : 24}
                className={clsx(
                  "shrink-0",
                  variant === "modal" ? "w-5 h-5" : "w-6 h-6"
                )}
                fallbackText={message.senderName}
              />
              <div className={clsx(
                "font-semibold leading-none",
                variant === "modal" 
                  ? "text-[0.7rem] text-gray-700" 
                  : "text-[0.725rem] text-slate-700"
              )}>
                {message.senderName}
              </div>
              <div className={clsx(
                "font-medium leading-none",
                variant === "modal"
                  ? "text-[0.65rem] text-gray-500"
                  : "text-[0.7rem] text-slate-400"
              )}>
                {formatChatMessageTime(message.sentAt)}
              </div>
            </div>
          )}

          {/* Message Content Container */}
          <div
            className={clsx(
              "flex",
              message.direction === "outbound"
                ? "flex-col items-end max-w-[70%]"
                : "flex-col items-start max-w-[70%]",
              message.direction === "inbound" && "ml-8", // Căn dọc với tên (6 + 2 = 8)
            )}
          >
            {/* Reply Preview */}
            {message.replyTo && (
              <div
                className={clsx(
                  "mb-1.5 px-3 py-1.5 rounded-md border-l-3 text-[0.8rem] max-w-full",
                  message.direction === "outbound"
                    ? "bg-blue-50 border-blue-400 text-blue-900"
                    : "bg-gray-100 border-gray-400 text-gray-700",
                )}
                style={{ borderLeftWidth: "3px" }}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <Reply className="w-3 h-3 flex-shrink-0" />
                  <span className="font-semibold text-[0.75rem]">
                    {message.direction === "outbound" ? "Trả lời" : "Đang trả lời"}
                  </span>
                </div>
                <div className="line-clamp-2 text-[0.8rem] leading-tight">
                  {message.replyTo.snippet}
                </div>
              </div>
            )}

            {/* Bubble text với status indicator */}
            {hasText && (
              <div className="relative">
                {/* Status indicator - absolute bên trái bubble */}
                {status === "sending" && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 text-[0.8rem] font-medium flex items-center gap-1 whitespace-nowrap">
                    <Loader2 className="w-3 h-3 animate-spin text-blue-700" />
                    <span className="text-blue-700">Đang gửi</span>
                  </div>
                )}
                {status === "failed" && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 text-[0.8rem] font-medium flex items-center gap-1 whitespace-nowrap group/error cursor-help">
                    <FiAlertCircle className="w-3 h-3 text-red-700" />
                    <span className="text-red-700">Thất bại</span>
                    {errorMessage && (
                      <div className="hidden group-hover/error:block absolute right-2.5 top-full mt-1 bg-red-600 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-normal min-w-[250px] max-w-[250px] z-10">
                        {errorMessage}
                      </div>
                    )}
                  </div>
                )}

                {/* Timestamp cho outbound - hiển thị absolute bên trái khi hover */}
                {/* Chỉ hiển thị khi KHÔNG có status sending/failed để tránh đè lên nhau */}
                {message.direction === "outbound" &&
                  status !== "sending" &&
                  status !== "failed" && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 opacity-0 group-hover/message:opacity-100 transition-opacity">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        {message.internalUser && (
                          <div className="text-[0.7rem] text-blue-600 font-semibold">
                            {message.internalUser.fullName}
                          </div>
                        )}
                        <div className="text-[0.7rem] font-semibold text-slate-500">
                          {formatChatMessageTime(message.sentAt)}
                        </div>
                      </div>
                    </div>
                  )}

                {/* Timestamp và Reply button cho inbound - hiển thị absolute bên phải khi hover */}
                {message.direction === "inbound" && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full pl-3 opacity-0 group-hover/message:opacity-100 transition-opacity flex items-center gap-2">
                    {onReplyClick && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onReplyClick()
                        }}
                        className="p-1 hover:text-blue-600 text-slate-500 transition-all"
                        title="Trả lời tin nhắn"
                      >
                        <FaReply  className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <div className="text-[0.7rem] font-semibold text-slate-500 whitespace-nowrap">
                      {formatChatMessageTime(message.sentAt)}
                    </div>
                  </div>
                )}

                {/* Bubble */}
                <div
                  className={clsx(
                    "px-4 py-2.5 rounded-md font-medium transition-opacity break-words words-break whitespace-pre-wrap",
                    variant === "modal"
                      ? message.direction === "outbound"
                        ? "bg-indigo-500 text-white rounded-br-sm shadow-sm"
                        : "bg-white text-gray-900 rounded-tl-sm border border-gray-300 shadow-sm"
                      : message.direction === "outbound"
                        ? "bg-blue-600 text-white rounded-br-sm"
                        : "bg-gray-200 text-gray-900 rounded-tl-sm",
                    status === "sending" && "opacity-70",
                    status === "failed" && "opacity-50",
                    variant === "modal" && status === "sending" && "ring-2 ring-indigo-300 ring-opacity-50",
                  )}
                >
                  {message.message}
                </div>
              </div>
            )}

            {/* Receipt Template */}
            {isReceiptTemplate && hasAttachments && message.attachments?.data?.[0]?.payload && (
              <div className={clsx(hasText ? "mt-1" : "", "relative")}>
                {/* Timestamp cho receipt khi không có text */}
                {!hasText && (
                  <>
                    {message.direction === "outbound" &&
                      status !== "sending" &&
                      status !== "failed" && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 opacity-0 group-hover/message:opacity-100 transition-opacity">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            {message.internalUser && (
                              <div className="text-[0.7rem] text-blue-600 font-semibold">
                                {message.internalUser.fullName}
                              </div>
                            )}
                            <div className="text-[0.7rem] font-semibold text-slate-500">
                              {formatChatMessageTime(message.sentAt)}
                            </div>
                          </div>
                        </div>
                      )}
                    {message.direction === "inbound" && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full pl-3 opacity-0 group-hover/message:opacity-100 transition-opacity">
                        <div className="text-[0.7rem] font-semibold text-slate-500 whitespace-nowrap">
                          {formatChatMessageTime(message.sentAt)}
                        </div>
                      </div>
                    )}
                  </>
                )}
                <ReceiptTemplate
                  attachment={message.attachments.data[0] as any}
                  direction={message.direction}
                />
              </div>
            )}

            {/* Other Attachments */}
            {!isReceiptTemplate && (hasAttachments || attachmentsToRender?.data?.length) && (
              <div className={clsx(hasText ? "mt-1" : "", "relative")}>
                {/* Loading indicator khi đang fetch metadata */}
                {isLoadingMetadata && !attachmentsToRender && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
                  </div>
                )}

                {/* Timestamp cho attachments khi không có text */}
                {!hasText && (
                  <>
                    {message.direction === "outbound" &&
                      status !== "sending" &&
                      status !== "failed" && (
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 opacity-0 group-hover/message:opacity-100 transition-opacity">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            {message.internalUser && (
                              <div className="text-[0.7rem] text-blue-600 font-semibold">
                                {message.internalUser.fullName}
                              </div>
                            )}
                            <div className="text-[0.7rem] font-semibold text-slate-500">
                              {formatChatMessageTime(message.sentAt)}
                            </div>
                          </div>
                        </div>
                      )}
                    {message.direction === "inbound" && (
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full pl-3 opacity-0 group-hover/message:opacity-100 transition-opacity">
                        <div className="text-[0.7rem] font-semibold text-slate-500 whitespace-nowrap">
                          {formatChatMessageTime(message.sentAt)}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Render attachments - sử dụng attachmentsMetadata nếu có, fallback về message.attachments */}
                {attachmentsToRender && (
                  <MessageAttachments
                    attachments={attachmentsToRender}
                    direction={message.direction}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  },
  (prevProps, nextProps) => {
    // Custom comparison function để tối ưu re-render
    // Chỉ re-render khi các props thực sự thay đổi
    return (
      prevProps.message.messageId === nextProps.message.messageId &&
      prevProps.message.message === nextProps.message.message &&
      prevProps.message.attachments === nextProps.message.attachments &&
      prevProps.message.messageType === nextProps.message.messageType &&
      prevProps.message.direction === nextProps.message.direction &&
      prevProps.message.sentAt === nextProps.message.sentAt &&
      prevProps.message.senderName === nextProps.message.senderName &&
      prevProps.message.internalUser?.id === nextProps.message.internalUser?.id &&
      prevProps.message.replyTo?.id === nextProps.message.replyTo?.id &&
      prevProps.message.replyTo?.snippet === nextProps.message.replyTo?.snippet &&
      prevProps.status === nextProps.status &&
      prevProps.errorMessage === nextProps.errorMessage &&
      prevProps.showDateSeparator === nextProps.showDateSeparator &&
      prevProps.dateSeparatorText === nextProps.dateSeparatorText &&
      prevProps.isFirstInGroup === nextProps.isFirstInGroup &&
      prevProps.profilePictureUrl === nextProps.profilePictureUrl &&
      prevProps.accessToken === nextProps.accessToken &&
      prevProps.onReplyClick === nextProps.onReplyClick &&
      prevProps.variant === nextProps.variant
    )
  },
)

export default ChatMessageItem
