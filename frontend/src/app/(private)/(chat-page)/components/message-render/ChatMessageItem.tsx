"use client"

import clsx from "clsx"
import { formatMessageTime } from "@/lib/server"
import { FacebookMessage } from "@/features/facebook/types"
import MessageAttachments from "./MessageAttachments"

interface ChatMessageItemProps {
  message: FacebookMessage
}

export default function ChatMessageItem({ message }: ChatMessageItemProps) {
  const hasText = Boolean(message.message?.trim())
  const hasAttachments = Boolean(message.attachments?.data?.length)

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
              "px-4 py-3 rounded-lg font-medium max-w-[70%]",
              message.direction === "outbound"
                ? "bg-blue-600 text-white rounded-br-none"
                : "bg-gray-200 text-gray-900 rounded-bl-none",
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

      {/* Timestamp */}
      <div
        className={clsx(
          "text-[12px] text-gray-600 mt-1 font-medium",
          message.direction === "outbound" ? "text-right" : "text-left",
        )}
      >
        {formatMessageTime(message.sentAt)}
      </div>
    </div>
  )
}
