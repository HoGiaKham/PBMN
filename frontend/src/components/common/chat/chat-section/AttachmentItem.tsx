"use client"

import { memo } from "react"
import type { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import {
  LuImage,
  LuVideo,
  LuPaperclip as Paperclip,
  LuX as X,
  LuLoader as Loader2,
} from "react-icons/lu"

interface AttachmentItemProps {
  attachment: MessageAttachment
  index: number
  sending?: boolean
  variant?: "default" | "template" // Style variant
  onRemove?: (index: number) => void
}

/**
 * AttachmentItem - Component để hiển thị attachment item
 * Dùng chung cho cả selectedAttachments và templateAttachments
 */
const AttachmentItem = memo<AttachmentItemProps>(
  ({ attachment, index, sending = false, variant = "default", onRemove }) => {
    // Style classes dựa trên variant
    const containerClass =
      variant === "template"
        ? "relative group bg-blue-50 border border-blue-200 rounded-md p-2.5 pr-9 flex items-center gap-2.5 text-sm hover:bg-blue-100 transition-all duration-200"
        : "relative group bg-slate-50 border border-slate-200 rounded-md p-2.5 pr-9 flex items-center gap-2.5 text-sm hover:bg-slate-100 transition-all duration-200"

    // Render icon dựa trên type
    const renderIcon = () => {
      const iconClass = "w-4 h-4"
      const containerBase = "p-1.5 rounded-md"

      switch (attachment.type) {
        case "image":
          return (
            <div className={`${containerBase} bg-gradient-to-br from-blue-100 to-blue-200`}>
              <LuImage className={`${iconClass} text-blue-600`} />
            </div>
          )
        case "video":
          return (
            <div className={`${containerBase} bg-gradient-to-br from-purple-100 to-purple-200`}>
              <LuVideo className={`${iconClass} text-purple-600`} />
            </div>
          )
        case "audio":
          return (
            <div className={`${containerBase} bg-gradient-to-br from-green-100 to-green-200`}>
              <LuVideo className={`${iconClass} text-green-600`} />
            </div>
          )
        case "file":
          return (
            <div className={`${containerBase} bg-gradient-to-br from-slate-100 to-slate-200`}>
              <Paperclip className={`${iconClass} text-slate-600`} />
            </div>
          )
        default:
          return (
            <div className={`${containerBase} bg-gradient-to-br from-slate-100 to-slate-200`}>
              <Paperclip className={`${iconClass} text-slate-600`} />
            </div>
          )
      }
    }

    // Render content (name/label) dựa trên variant
    const renderContent = () => {
      if (variant === "template") {
        return (
          <div className="flex flex-col">
            <span className="text-blue-700 font-medium text-[0.8rem] max-w-[120px] truncate">
              {attachment.name || `${attachment.type} từ mẫu`}
            </span>
            <span className="text-blue-500 text-[0.7rem]">
              {attachment.attachmentId ? "Đã upload" : "Template"}
            </span>
          </div>
        )
      }

      return (
        <span className="text-slate-700 font-medium max-w-[150px] truncate text-[0.8rem]">
          {attachment.name || `${attachment.type}`}
        </span>
      )
    }

    return (
      <div className={containerClass}>
        {/* Loading overlay */}
        {sending && (
          <div className="absolute inset-0 bg-white/80 rounded-md flex items-center justify-center">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          </div>
        )}

        {/* Icon */}
        {renderIcon()}

        {/* Content */}
        {renderContent()}

        {/* Remove button */}
        {!sending && onRemove && (
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="absolute -right-1 -top-1 p-1 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md hover:scale-110 active:scale-95"
            aria-label="Xóa attachment"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
    )
  },
  // Memo comparison function - chỉ re-render khi props thay đổi
  (prevProps, nextProps) => {
    // So sánh reference của attachment object (nếu không thay đổi thì không re-render)
    if (prevProps.attachment !== nextProps.attachment) {
      // Kiểm tra các fields quan trọng
      if (
        prevProps.attachment.id !== nextProps.attachment.id ||
        prevProps.attachment.name !== nextProps.attachment.name ||
        prevProps.attachment.type !== nextProps.attachment.type ||
        prevProps.attachment.attachmentId !== nextProps.attachment.attachmentId
      ) {
        return false // Re-render
      }
    }

    // Kiểm tra các props khác
    return (
      prevProps.sending === nextProps.sending &&
      prevProps.variant === nextProps.variant &&
      prevProps.index === nextProps.index &&
      prevProps.onRemove === nextProps.onRemove
    )
  },
)

AttachmentItem.displayName = "AttachmentItem"

export default AttachmentItem
