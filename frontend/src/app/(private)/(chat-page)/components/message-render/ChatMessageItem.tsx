"use client"

import clsx from "clsx"
import { formatMessageTime } from "@/lib/server"
import { FacebookMessage } from "@/features/facebook/types"
import MessageAttachments from "./MessageAttachments"
import { Loader2, AlertCircle } from "lucide-react"

interface ChatMessageItemProps {
  message: FacebookMessage
  status?: 'sending' | 'sent' | 'failed'
}

export default function ChatMessageItem({ message, status }: ChatMessageItemProps) {
  const hasText = Boolean(message.message?.trim())
  const hasAttachments = Boolean(message.attachments?.data?.length)
  
  if (!hasText && !hasAttachments) return null;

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
              status === 'sending' && "opacity-60", // Dim while sending
              status === 'failed' && "opacity-50", // More dim if failed
            )}
          >
            {message.message}
          </div>
        </div>
      )}

      {/* Attachments — nằm ngoài bubble */}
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

      {/* Timestamp with status indicator */}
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
