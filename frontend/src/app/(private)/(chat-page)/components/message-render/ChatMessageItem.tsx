"use client"

import clsx from "clsx"
import { formatMessageTime } from "@/lib/server"
import { FacebookMessage } from "@/features/facebook/types"
import MessageAttachments from "./MessageAttachments"
import { Loader2, AlertCircle } from "lucide-react"

// ⚡️ Regex pattern cho message hệ thống (Facebook template)
const SYSTEM_MESSAGE_PATTERNS: RegExp[] = [
  /^.+ đã (trả lời|nhấp vào) một quảng cáo\.$/i,
]

interface ChatMessageItemProps {
  message: FacebookMessage
  status?: 'sending' | 'sent' | 'failed'
}

// ✅ Hàm check tin nhắn hệ thống — local cho component, không ảnh hưởng toàn cục
function isSystemMessage(msg: FacebookMessage): boolean {
  if (!msg.message || msg.direction !== "outbound") return false
  return SYSTEM_MESSAGE_PATTERNS.some((pattern) => pattern.test(msg.message.trim()))
}

export default function ChatMessageItem({ message, status }: ChatMessageItemProps) {
  const hasText = Boolean(message.message?.trim())
  const hasAttachments = Boolean(message.attachments?.data?.length)
  const systemMessage = isSystemMessage(message)

  // ✅ Nếu là system message → render dạng thông báo giữa màn hình
  if (systemMessage) {
    return (
      <div className="w-full flex justify-center mt-2 mb-4">
        <div className="text-slate-500 text-[0.8rem] font-semibold italic bg-gray-100 px-3 py-1 rounded-full">
          {message.message}
        </div>
      </div>
    )
  }

  // ❌ Không có nội dung, bỏ qua
  if (!hasText && !hasAttachments) return null

  return (
    <div className="w-full">
      {/* Bubble text */}
      {hasText && (
        <div
          className={clsx(
            "flex",
            message.direction === "outbound" ? "justify-end" : "justify-start",
          )}
        >
          <div
            className={clsx(
              "px-4 py-3 rounded-lg font-medium max-w-[70%] transition-opacity",
              message.direction === "outbound"
                ? "bg-blue-600 text-white rounded-br-none"
                : "bg-gray-200 text-gray-900 rounded-bl-none",
              status === 'sending' && "opacity-60",
              status === 'failed' && "opacity-50",
            )}
          >
            {message.message}
          </div>
        </div>
      )}

      {/* Attachments */}
      {hasAttachments && (
        <div
          className={clsx(
            "flex mt-2",
            message.direction === "outbound" ? "justify-end" : "justify-start",
          )}
        >
          <MessageAttachments attachments={message.attachments} direction={message.direction} />
        </div>
      )}

      {/* Timestamp + status */}
      <div
        className={clsx(
          "text-[12px] mt-1 font-medium flex items-center gap-1",
          message.direction === "outbound" ? "justify-end" : "justify-start",
        )}
      >
        {status === 'sending' && (
          <>
            <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
            <span className="text-blue-500">Đang gửi...</span>
          </>
        )}
        {status === 'failed' && (
          <>
            <AlertCircle className="w-3 h-3 text-red-500" />
            <span className="text-red-500">Gửi thất bại</span>
          </>
        )}
        {!status && (
          <span className="text-gray-600">{formatMessageTime(message.sentAt)}</span>
        )}
      </div>
    </div>
  )
}
