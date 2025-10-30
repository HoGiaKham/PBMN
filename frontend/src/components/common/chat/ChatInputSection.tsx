"use client"

import { ChatTextarea } from "@/components/common/chat/ChatTextarea"
import { EmojiPickerButton } from "@/components/common/chat/EmojiPickerButton"
import { ConversationQuickReplyMessageSelector } from "@/components/common/conversation-quick-reply-message"
import ConversationTagsSelector from "@/components/common/conversation-tag/ConversationTagsSelector"
import { Tag } from "@/features/conversation-tags"
import { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import { getFacebookPictureUrl } from "@/lib/constants/facebook"
import Image from "next/image"
import { memo, useMemo } from "react"
import {
  LuLoader as Loader2,
  LuImage,
  LuVideo,
  LuPaperclip as Paperclip,
  LuSendHorizontal as SendHorizontal,
  LuX as X,
} from "react-icons/lu"
import { IoIosArrowRoundBack, IoIosArrowRoundForward } from "react-icons/io"
import ChatFileSelector from "./ChatFileSelector"
import { Channel } from "@/features/channel/types"

interface ChatInputSectionProps {
  // Basic input props
  input: string
  setInput: (value: string) => void
  sending: boolean
  onSend: () => void

  // Attachments handling (đã upload lên Facebook)
  onAttachmentsSelected: (attachments: Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template"; name?: string }>) => void
  selectedAttachments: Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template"; name?: string }>
  onRemoveAttachment: (index: number) => void

  // Template attachments handling
  templateAttachments?: any[]
  onRemoveTemplateAttachment?: (index: number) => void

  // Tags
  allTags: Tag[]
  assignedTags: Tag[]
  onAssignTag: (tagId: number) => void
  onUnassignTag: (tagId: number) => void

  // Template messages
  templateMessages: any[]
  currentMessageIndex: number
  onTemplateSelect: (messages: any[]) => void
  onTemplateClear: () => void
  onTemplateNext: () => void
  onTemplatePrev: () => void
  channelId?: number
  channelMetadata?: Record<number, Channel>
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
  allTags,
  assignedTags,
  onAssignTag,
  onUnassignTag,
  templateMessages,
  currentMessageIndex,
  onTemplateSelect,
  onTemplateClear,
  onTemplateNext,
  onTemplatePrev,
  channelId,
  channelMetadata,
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
    const textarea = document.querySelector('textarea[placeholder*="tin nhắn"]') as HTMLTextAreaElement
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
      <ConversationTagsSelector
        allTags={allTags}
        assignedTags={assignedTags}
        onAssignTag={onAssignTag}
        onUnassignTag={onUnassignTag}
      />

      {/* Textarea và File Preview */}
      <div className="relative border border-b-0 border-line bg-white rounded-tl-lg">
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
          {/* Textarea */}
          <div className="px-3 pt-3">
            <ChatTextarea
              value={input}
              onChange={setInput}
              onSubmit={onSend}
              placeholder={sending ? "Đang gửi tin nhắn..." : "Nhập tin nhắn..."}
              disabled={false}
              maxHeight={120}
            />
          </div>

          {/* Attachments preview */}
          {(selectedAttachments.length > 0 || templateAttachments.length > 0) && (
            <div className="px-3 pb-3">
              <div className="flex flex-wrap gap-2">
                {/* Selected Attachments (đã upload lên Facebook) */}
                {selectedAttachments.map((attachment, index) => (
                  <div
                    key={`attachment-${index}`}
                    className="relative group bg-slate-50 border border-slate-200 rounded-md p-2.5 pr-9 flex items-center gap-2.5 text-sm hover:bg-slate-100 transition-all duration-200"
                  >
                    {/* Loading overlay */}
                    {sending && (
                      <div className="absolute inset-0 bg-white/80 rounded-md flex items-center justify-center">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      </div>
                    )}

                    {attachment.type === "image" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-blue-100 to-blue-200">
                        <LuImage className="w-4 h-4 text-blue-600" />
                      </div>
                    )}
                    {attachment.type === "video" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-purple-100 to-purple-200">
                        <LuVideo className="w-4 h-4 text-purple-600" />
                      </div>
                    )}
                    {attachment.type !== "image" && attachment.type !== "video" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-slate-100 to-slate-200">
                        <Paperclip className="w-4 h-4 text-slate-600" />
                      </div>
                    )}
                    <span className="text-slate-700 font-medium max-w-[150px] truncate text-[0.8rem]">
                      {attachment.name || `${attachment.type}`}
                    </span>
                    {!sending && (
                      <button
                        type="button"
                        onClick={() => onRemoveAttachment(index)}
                        className="absolute -right-1 -top-1 p-1 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md hover:scale-110 active:scale-95"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}

                {/* Template Attachments - now editable */}
                {templateAttachments.map((att: MessageAttachment, idx: number) => (
                  <div
                    key={`att-${idx}`}
                    className="relative group bg-blue-50 border border-blue-200 rounded-md p-2.5 pr-9 flex items-center gap-2.5 text-sm hover:bg-blue-100 transition-all duration-200"
                  >
                    {att.type === "image" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-blue-100 to-blue-200">
                        <LuImage className="w-4 h-4 text-blue-600" />
                      </div>
                    )}
                    {att.type === "video" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-purple-100 to-purple-200">
                        <LuVideo className="w-4 h-4 text-purple-600" />
                      </div>
                    )}
                    {att.type === "audio" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-green-100 to-green-200">
                        <LuVideo className="w-4 h-4 text-green-600" />
                      </div>
                    )}
                    {att.type === "file" && (
                      <div className="p-1.5 rounded-md bg-gradient-to-br from-slate-100 to-slate-200">
                        <Paperclip className="w-4 h-4 text-slate-600" />
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-blue-700 font-medium text-[0.8rem] max-w-[120px] truncate">
                        {att.name || `${att.type} từ mẫu`}
                      </span>
                      <span className="text-blue-500 text-[0.7rem]">Template</span>
                    </div>
                    {!sending && onRemoveTemplateAttachment && (
                      <button
                        type="button"
                        onClick={() => onRemoveTemplateAttachment(idx)}
                        className="absolute -right-1 -top-1 p-1 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-md hover:scale-110 active:scale-95"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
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
            <div className="min-w-[30px] min-h-[30px] max-w-[30px] max-h-[30px] rounded-full flex-shrink-0 overflow-hidden border border-line">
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
          <ChatFileSelector
            onAttachmentsSelected={onAttachmentsSelected}
            pageId={pageId}
            accessToken={accessToken}
          />

          {/* Emoji Button */}
          <EmojiPickerButton onEmojiSelect={insertEmoji} />

          {/* Quick Reply Selector */}
          <ConversationQuickReplyMessageSelector onSelect={onTemplateSelect} />

          {/* Send Button */}
          <button
            type="button"
            onClick={onSend}
            disabled={
              sending ||
              (templateMessages.length === 0 && !input.trim() && selectedAttachments.length === 0)
            }
            className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:text-slate-600 disabled:hover:bg-transparent"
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
