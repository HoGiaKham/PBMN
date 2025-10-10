"use client"

import clsx from "clsx"
import { formatChatMessageTime } from "@/lib/server/date"
import { FacebookMessage } from "@/features/facebook/types"
import MessageAttachments from "@/components/common/chat/message-render/MessageAttachments"
import { Loader2, AlertCircle } from "lucide-react"
import { memo } from "react"

// ⚡️ Regex pattern cho message hệ thống (Facebook template)
const SYSTEM_MESSAGE_PATTERNS: RegExp[] = [/^.+ đã (trả lời|nhấp vào) một quảng cáo\.$/i]

interface ChatMessageItemProps {
  message: FacebookMessage
  status?: "sending" | "sent" | "failed"
  showTimestamp?: boolean
  showDateSeparator?: boolean
  dateSeparatorText?: string
  isFirstInGroup?: boolean
}

// ✅ Hàm check tin nhắn hệ thống — local cho component, không ảnh hưởng toàn cục
function isSystemMessage(msg: FacebookMessage): boolean {
  if (!msg.message || msg.direction !== "outbound") return false
  return SYSTEM_MESSAGE_PATTERNS.some((pattern) => pattern.test(msg.message.trim()))
}

// Memo component để chỉ rerender khi props thay đổi
const ChatMessageItem = memo(function ChatMessageItem({
  message,
  status,
  showTimestamp = true,
  showDateSeparator = false,
  dateSeparatorText,
  isFirstInGroup = true,
}: ChatMessageItemProps) {
  const hasText = Boolean(message.message?.trim())
  const hasAttachments = Boolean(message.attachments?.data?.length)
  const systemMessage = isSystemMessage(message)

  // ✅ Nếu là system message → render dạng thông báo giữa màn hình
  if (systemMessage) {
    return (
      <div className="w-full flex justify-center mt-2 mb-4">
        <div className="text-slate-500 text-[0.8rem] font-semibold italic bg-gray-100 px-3 py-1 rounded-full whitespace-pre-wrap">
          {message.message}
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
        <div className="flex items-center justify-center my-8"> 
          <div className="text-slate-700 text-[0.825rem] font-semibold">
            {dateSeparatorText}
          </div> 
        </div>
      )}

      {/* Message Container */}
      <div
        className={clsx(
          "flex gap-2",
          message.direction === "outbound" ? "justify-end" : "justify-start",
        )}
      >
        {/* Avatar chỉ cho tin nhắn inbound và chỉ khi là message đầu tiên trong nhóm */}
        {message.direction === "inbound" && isFirstInGroup ? (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-1">
            {message.senderName?.charAt(0)?.toUpperCase() || "U"}
          </div>
        ) : message.direction === "inbound" ? (
          <div className="w-8 h-8 flex-shrink-0" />
        ) : null}

        {/* Message Content */}
        <div
          className={clsx(
            "flex flex-col max-w-[70%]",
            message.direction === "outbound" ? "items-end" : "items-start",
          )}
        >
          {/* Sender name cho inbound - chỉ hiển thị khi là message đầu tiên trong nhóm */}
          {message.direction === "inbound" && message.senderName && isFirstInGroup && (
            <div className="text-[0.775rem] text-slate-600 mb-1 px-1">{message.senderName}</div>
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
                <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 text-[0.8rem] font-medium flex items-center gap-1 whitespace-nowrap">
                  <AlertCircle className="w-3 h-3 text-red-700" />
                  <span className="text-red-700">Thất bại</span>
                </div>
              )}

              {/* Bubble */}
              <div
                className={clsx(
                  "px-4 py-3 rounded-[24px] font-medium transition-opacity break-words whitespace-pre-wrap",
                  message.direction === "outbound"
                    ? "bg-blue-600 text-white rounded-br-none"
                    : "bg-gray-200 text-gray-900 rounded-tl-none",
                  status === "sending" && "opacity-70",
                  status === "failed" && "opacity-50",
                )}
              >
                {message.message}
              </div>
            </div>
          )}

          {/* Attachments */}
          {hasAttachments && (
            <div className="mt-2 mb-1">
              <MessageAttachments attachments={message.attachments} direction={message.direction} />
            </div>
          )}

          {/* Timestamp - luôn hiển thị thời gian */}
          {showTimestamp && (
            <div className="text-[12px] mt-2 font-medium text-gray-600">
              {formatChatMessageTime(message.sentAt)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

export default ChatMessageItem
