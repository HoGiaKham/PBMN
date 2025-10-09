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
  showTimestamp?: boolean
  showDateSeparator?: boolean
  dateSeparatorText?: string
}

// ✅ Hàm check tin nhắn hệ thống — local cho component, không ảnh hưởng toàn cục
function isSystemMessage(msg: FacebookMessage): boolean {
  if (!msg.message || msg.direction !== "outbound") return false
  return SYSTEM_MESSAGE_PATTERNS.some((pattern) => pattern.test(msg.message.trim()))
}

export default function ChatMessageItem({ 
  message, 
  status, 
  showTimestamp = true, 
  showDateSeparator = false, 
  dateSeparatorText 
}: ChatMessageItemProps) {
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
      {/* Date Separator */}
      {showDateSeparator && dateSeparatorText && (
        <div className="flex items-center my-4">
          <div className="flex-1 h-px bg-gray-300"></div>
          <div className="px-3 py-1 mx-4 bg-white text-gray-500 text-xs font-medium rounded-full border">
            {dateSeparatorText}
          </div>
          <div className="flex-1 h-px bg-gray-300"></div>
        </div>
      )}

      {/* Message Container */}
      <div className={clsx(
        "flex gap-2",
        message.direction === "outbound" ? "justify-end" : "justify-start"
      )}>
        {/* Avatar chỉ cho tin nhắn inbound */}
        {message.direction === "inbound" && (
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-1">
            {message.senderName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        )}

        {/* Message Content */}
        <div className={clsx(
          "flex flex-col max-w-[70%]",
          message.direction === "outbound" ? "items-end" : "items-start"
        )}>
          {/* Sender name cho inbound */}
          {message.direction === "inbound" && message.senderName && (
            <div className="text-xs text-gray-600 mb-1 px-1">
              {message.senderName}
            </div>
          )}

          {/* Bubble text */}
          {hasText && (
            <div
              className={clsx(
                "px-4 py-3 rounded-lg font-medium transition-opacity break-words",
                message.direction === "outbound"
                  ? "bg-blue-600 text-white rounded-br-none"
                  : "bg-gray-200 text-gray-900 rounded-bl-none",
                status === 'sending' && "opacity-60",
                status === 'failed' && "opacity-50",
              )}
            >
              {message.message}
            </div>
          )}

          {/* Attachments */}
          {hasAttachments && (
            <div className="mt-2">
              <MessageAttachments attachments={message.attachments} direction={message.direction} />
            </div>
          )}

          {/* Timestamp + status */}
          {showTimestamp && (
            <div className="text-[12px] mt-1 font-medium flex items-center gap-1">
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
          )}
        </div>
      </div>
    </div>
  )
}
