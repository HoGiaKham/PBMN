"use client"

import { ChatTextarea } from "@/components/common/chat/chat-section/ChatTextarea"
import { EmojiPickerButton } from "@/components/common/chat/chat-section/EmojiPickerButton"
import { ConversationQuickReplyMessageSelector } from "@/components/common/chat/conversation-quick-reply-message"
import ConversationTagsSelector from "@/components/common/chat/conversation-tag/ConversationTagsSelector"
import type { Channel } from "@/features/channel/types"
import type { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"
import { type FacebookMessage } from "@/features/conversation/dtos"
import { formatChatMessageTime } from "@/components/common/chat/chat-section/message-render/messageUtils"
import Image from "next/image"
import { memo, useMemo } from "react"
import { IoIosArrowRoundBack, IoIosArrowRoundForward } from "react-icons/io"
import {
  LuLoader as Loader2,
  LuReply as Reply,
  LuSendHorizontal as SendHorizontal,
  LuX as X,
} from "react-icons/lu"
import AttachmentItem from "./AttachmentItem"
import ChatFileSelector from "./ChatFileSelector"

interface ChatInputSectionProps {
  // Basic input props
  input: string
  setInput: (value: string) => void
  sending: boolean
  onSend: () => void

  // Attachments handling (MessageAttachment format - thống nhất với template)
  onAttachmentsSelected: (attachments: Array<MessageAttachment>) => void
  selectedAttachments: Array<MessageAttachment>
  onRemoveAttachment: (index: number) => void

  // Template attachments handling (cũng là MessageAttachment)
  templateAttachments?: MessageAttachment[]
  onRemoveTemplateAttachment?: (index: number) => void

  // Tags removed - ConversationTagsSelector gets from context

  // Template messages
  templateMessages: any[]
  currentMessageIndex: number
  onTemplateSelect: (messages: any[]) => void
  onTemplateClear: () => void
  onTemplateNext: () => void
  onTemplatePrev: () => void

  // Reply message
  replyMessage?: FacebookMessage | null
  onReplyCancel?: () => void

  channelId?: string
  channelMetadata?: Record<string, Channel>

  // Block status
  isBlocked?: boolean
}

export const ChatInputSection = memo(function ChatInputSection({
  input,
  setInput,
  sending,
  onSend,
  onAttachmentsSelected,
  selectedAttachments,
  onRemoveAttachment,
  templateAttachments = [],
  onRemoveTemplateAttachment,
  templateMessages,
  currentMessageIndex,
  onTemplateSelect,
  onTemplateClear,
  onTemplateNext,
  onTemplatePrev,
  replyMessage,
  onReplyCancel,
  channelId,
  channelMetadata,
  isBlocked = false,
}: ChatInputSectionProps) {
  // Memoize channel data để tránh re-render không cần thiết
  const currentChannel = useMemo(() => {
    if (!channelId || !channelMetadata) return null
    return channelMetadata[channelId]
  }, [channelId, channelMetadata])

  const pageId = useMemo(() => currentChannel?.providerId, [currentChannel])
  const pageName = useMemo(() => currentChannel?.providerName, [currentChannel])
  const accessToken = useMemo(
    () => currentChannel?.accountChannels?.[0]?.accessToken,
    [currentChannel],
  )

  const insertEmoji = (emoji: string) => {
    const textarea = document.querySelector(
      'textarea[placeholder*="tin nhắn"]',
    ) as HTMLTextAreaElement
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const newValue = input.substring(0, start) + emoji + input.substring(end)

    setInput(newValue)

    requestAnimationFrame(() => {
      textarea.selectionStart = textarea.selectionEnd = start + emoji.length
      textarea.focus()
    })
  }

  return (
    <div className="relative p-4 pt-0 mt-8">
      {/* Conversation Tags Selector */}
      <ConversationTagsSelector />

      {/* Blocked User Notification */}
      {isBlocked && (
        <div className="mb-3 px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-700">
              Người dùng đã bị chặn
            </p>
            <p className="text-xs text-red-600 mt-0.5">
              Không thể gửi tin nhắn cho người dùng này
            </p>
          </div>
        </div>
      )}

      {/* Textarea và File Preview */}
      <div className={`relative border border-b-0 border-line bg-white rounded-tl-lg ${isBlocked ? "opacity-60" : ""}`}>
        {/* Template Messages Navigation - Absolute positioned */}
        {templateMessages.length > 0 && (
          <div className="absolute -top-10 left-0 flex items-center gap-2 z-10">
            {templateMessages.length > 1 && (
              <>
                <button
                  onClick={onTemplatePrev}
                  disabled={currentMessageIndex === 0}
                  className="px-3 py-1.5 text-xs font-medium flex items-center justify-center bg-white border border-slate-200 rounded-df hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  <IoIosArrowRoundBack className="w-4 h-4" /> Trước
                </button>
                <div className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-blue-50 border border-blue-200 rounded-df">
                  {currentMessageIndex + 1}/{templateMessages.length}
                </div>
                <button
                  onClick={onTemplateNext}
                  disabled={currentMessageIndex === templateMessages.length - 1}
                  className="px-3 py-1.5 text-xs font-medium flex items-center justify-center bg-white border border-slate-200 rounded-df hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
                >
                  Tiếp <IoIosArrowRoundForward className="w-4 h-4" />
                </button>
              </>
            )}
            {templateMessages.length === 1 && (
              <div className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-blue-50 border border-blue-200 rounded-df">
                1 tin nhắn
              </div>
            )}
            <button
              onClick={onTemplateClear}
              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-all shadow-sm bg-white border border-slate-200"
              title="Hủy mẫu tin nhắn"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex flex-col">
          {/* Reply Message Preview - Compact inline */}
          {replyMessage && (
            <div className="mx-3 mt-2 px-2.5 py-2 bg-blue-50 border-l-2 border-blue-400 rounded flex items-center gap-2 text-xs">

              <span className="text-slate-700 truncate">
                <span className="font-semibold text-blue-700">
                  Đang trả lời {replyMessage.senderName || "Người dùng"}:
                </span>
                {" "}
                {replyMessage.message || "Tin nhắn có file đính kèm"}
              </span>
              {onReplyCancel && (
                <button
                  onClick={onReplyCancel}
                  className="ml-auto p-0.5 text-slate-400 hover:text-red-600 transition-colors shrink-0"
                  title="Hủy trả lời"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Textarea */}
          <div className="px-3 pt-3">
            <ChatTextarea
              value={input}
              onChange={setInput}
              onSubmit={onSend}
              placeholder={
                isBlocked
                  ? "Người dùng đã bị chặn, không thể gửi tin nhắn"
                  : sending
                    ? "Đang gửi tin nhắn..."
                    : "Nhập tin nhắn..."
              }
              disabled={isBlocked || sending}
              maxHeight={120}
            />
          </div>

          {/* Attachments preview */}
          {(selectedAttachments.length > 0 || templateAttachments.length > 0) && (
            <div className="px-3 pb-3">
              <div className="flex flex-wrap gap-2">
                {/* Selected Attachments (chỉ hiển thị khi KHÔNG có template) */}
                {!templateAttachments.length &&
                  selectedAttachments.map((attachment, index) => (
                    <AttachmentItem
                      key={`selected-${attachment.id}-${index}`}
                      attachment={attachment}
                      index={index}
                      sending={sending}
                      variant="default"
                      onRemove={onRemoveAttachment}
                    />
                  ))}

                {/* Template Attachments (MessageAttachment format - đã bao gồm file bổ sung) */}
                {templateAttachments.map((attachment, index) => (
                  <AttachmentItem
                    key={`template-${attachment.id}-${index}`}
                    attachment={attachment}
                    index={index}
                    sending={sending}
                    variant="template"
                    onRemove={onRemoveTemplateAttachment}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="flex items-center justify-between gap-3 bg-white rounded-b-lg p-3 border border-line">
        {/* Left: Avatar and Page Name */}
        <div className="flex-1 flex items-center gap-3">
          {pageId && (
            <div className="min-w-[30px] min-h-[30px] max-w-[30px] max-h-[30px] rounded-full shrink-0 overflow-hidden border border-line">
              <Image
                src={getFacebookPictureUrl(pageId, "normal")}
                alt={pageId}
                width={30}
                height={30}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {pageName && (
            <span className="text-[0.8rem] font-semibold text-slate-700 truncate">{pageName}</span>
          )}
        </div>

        {/* Right: Action Buttons */}
        <div className="flex items-center gap-2">
          {/* File Button - Using ChatFileSelector */}
          <div className={isBlocked ? "pointer-events-none opacity-50" : ""}>
            <ChatFileSelector
              onAttachmentsSelected={onAttachmentsSelected}
              pageId={pageId}
              accessToken={accessToken}
            />
          </div>

          {/* Emoji Button */}
          <div className={isBlocked ? "pointer-events-none opacity-50" : ""}>
            <EmojiPickerButton onEmojiSelect={insertEmoji} />
          </div>

          {/* Quick Reply Selector */}
          <div className={isBlocked ? "pointer-events-none opacity-50" : ""}>
            <ConversationQuickReplyMessageSelector onSelect={onTemplateSelect} />
          </div>

          {/* Send Button */}
          <button
            type="button"
            onClick={onSend}
            disabled={
              isBlocked ||
              sending ||
              (templateMessages.length === 0 && !input.trim() && selectedAttachments.length === 0)
            }
            className="outline-none p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:text-slate-600 disabled:hover:bg-transparent"
          >
            {sending ? (
              <Loader2 size={20} className="animate-spin text-blue-600" />
            ) : (
              <SendHorizontal size={20} />
            )}
          </button>
        </div>
      </div>
    </div>
  )
})
