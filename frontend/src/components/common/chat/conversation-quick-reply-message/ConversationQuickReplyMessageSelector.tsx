"use client"

import { useConversationsContext } from "@/context/ConversationsContext"
import { useChannelSettingsContext } from "@/context/ChannelSettingsContext"
import type {
  QuickReplyTemplate,
  TemplateMessage,
} from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import clsx from "clsx"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { TbMessage2Code } from "react-icons/tb"
import { BiEditAlt } from "react-icons/bi"

interface ConversationQuickReplyMessageSelectorProps {
  onSelect: (messages: TemplateMessage[]) => void
}

export default function ConversationQuickReplyMessageSelector({
  onSelect,
}: ConversationQuickReplyMessageSelectorProps) {
  const { selectedConversation } = useConversationsContext()
  const { getSettings } = useChannelSettingsContext()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const templates = useMemo(() => {
    if (!selectedConversation) return []
    const templates = getSettings(selectedConversation.channelId)?.quickTemplateMessages || []
    return templates.sort((a, b) => (a.order || 0) - (b.order || 0))
  }, [selectedConversation, getSettings])

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const handleTemplateClick = (template: QuickReplyTemplate) => {
    // Gửi toàn bộ messages, mỗi message sẽ là 1 message Facebook riêng biệt
    onSelect(template.messages)
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
        title="Mẫu tin nhắn nhanh"
      >
        <TbMessage2Code size={20} />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute bottom-full right-0 mb-2 w-[500px] max-w-[90vw] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-3 border-b border-line flex items-center justify-between">
            <div className="text-[0.85rem] font-semibold text-slate-700">
              Chọn mẫu tin nhắn nhanh
            </div>
            {selectedConversation ? (
              <Link
                href={`/channels/${selectedConversation.channelId}/settings?tab=templates`}
                className="text-slate-700 transition-colors hover:text-primary"
              >
                <BiEditAlt className="w-4.5 h-4.5" />
              </Link>
            ) : (
              <span className="text-slate-400 cursor-not-allowed opacity-50">
                <BiEditAlt className="w-4.5 h-4.5" />
              </span>
            )}
          </div>
          <div className="py-2">
            <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
              {templates.length === 0 ? (
                <div className="text-slate-500 text-center py-2">Không có mẫu tin nhắn nhanh</div>
              ) : (
                <div className="space-y-1">
                  {templates.map((template, index) => {
                    const messageText = template.messages
                      .map((message: any) => message.text)
                      .filter(Boolean)
                      .join(" ")

                    return (
                      <button
                        key={template.id}
                        onClick={() => handleTemplateClick(template)}
                        className={clsx(
                          "w-full text-left flex items-center gap-3 px-3 py-1 transition-all",
                          "hover:bg-slate-50 border border-transparent hover:border-slate-200",
                        )}
                      >
                        <div className="min-w-[20px] text-center">{index + 1}.</div>
                        {template.topic ? (
                          <div
                            className="w-[100px] min-w-[100px] px-3 h-[25px] flex items-center justify-center text-white text-[0.7rem] font-semibold rounded-sm truncate"
                            style={{ backgroundColor: template.topic.color }}
                          >
                            <p className="truncate w-full text-center">{template.topic.name}</p>
                          </div>
                        ) : (
                          <div
                            className="w-[100px] min-w-[100px] px-3 h-[25px] flex items-center justify-center text-white text-xs font-semibold rounded-sm truncate"
                            style={{ backgroundColor: "#fff" }}
                          ></div>
                        )}

                        <div className="text-[0.8rem] text-slate-700 line-clamp-1">
                          {messageText}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
