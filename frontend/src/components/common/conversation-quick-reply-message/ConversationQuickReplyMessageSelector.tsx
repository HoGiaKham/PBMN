"use client"

import { useChatPageContext } from "@/context/ChatPageContext"
import { TemplateMessage } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import clsx from "clsx"
import { useEffect, useMemo, useRef, useState } from "react"
import { LuMessageSquare as MessageIcon, LuChevronDown } from "react-icons/lu"

interface ConversationQuickReplyMessageSelectorProps {
  onSelect: (messages: TemplateMessage[]) => void
}

export default function ConversationQuickReplyMessageSelector({
  onSelect,
}: ConversationQuickReplyMessageSelectorProps) {
  const { selectedConversation, getSettings } = useChatPageContext()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const templates = useMemo(() => {
    if (!selectedConversation) return []
    return getSettings(selectedConversation.channelId)?.quickTemplateMessages || []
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

  const handleTemplateClick = (template: any) => {
    // Gửi toàn bộ messages, mỗi message sẽ là 1 message Facebook riêng biệt
    onSelect(template.messages)
    setIsOpen(false)
  }

  if (templates.length === 0) return null

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "flex items-center gap-2 px-3 py-2 rounded-lg transition-all border",
          "text-slate-700 hover:bg-slate-50",
          isOpen ? "bg-slate-50 border-slate-300" : "bg-white border-slate-200",
        )}
      >
        <MessageIcon className="w-4 h-4" />
        <span className="text-xs font-semibold">Mẫu nhanh</span>
        <LuChevronDown
          className={clsx("w-3.5 h-3.5 transition-transform", isOpen && "rotate-180")}
        />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute bottom-full left-0 mb-2 w-[500px] max-w-[90vw] bg-white border border-line rounded-lg shadow-lg z-50">
          <div className="p-3">
            <div className="text-xs font-semibold text-slate-700 mb-2">Chọn mẫu tin nhắn nhanh</div>
            <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
              <div className="space-y-1">
                {templates.map((template) => {
                  const messageText = template.messages
                    .map((message: any) => message.text)
                    .filter(Boolean)
                    .join(" ")
                  const displayTitle =
                    template.topic?.name ||
                    messageText.slice(0, 50) + (messageText.length > 50 ? "..." : "")

                  return (
                    <button
                      key={template.id}
                      onClick={() => handleTemplateClick(template)}
                      className={clsx(
                        "w-full text-left px-3 py-2 rounded-md transition-all",
                        "hover:bg-slate-50 border border-transparent hover:border-slate-200",
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {template.topic && (
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: template.topic.color }}
                          />
                        )}
                        <div className="text-xs font-medium text-slate-800 line-clamp-1">
                          {displayTitle}
                        </div>
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-2">{messageText}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
