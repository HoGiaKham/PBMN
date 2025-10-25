"use client"

import React, { useState, useRef, useEffect, forwardRef } from "react"
import { LuSmile as Smile, LuPaperclip as Paperclip } from "react-icons/lu"
import { EmojiPicker } from "frimousse"

interface ChatTextareaProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder?: string
  disabled?: boolean
  maxHeight?: number
  className?: string
  onFileAttach?: () => void
}

export const ChatTextarea = forwardRef<HTMLTextAreaElement, ChatTextareaProps>(
  (
    {
      value = "",
      onChange,
      onSubmit,
      placeholder,
      disabled,
      maxHeight = 120,
      className = "",
      onFileAttach,
    },
    ref,
  ) => {
    const [showEmoji, setShowEmoji] = useState(false)
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)
    const pickerRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
      const handleMouseDown = (e: MouseEvent) => {
        if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
          setShowEmoji(false)
        }
      }

      if (showEmoji) {
        document.addEventListener("mousedown", handleMouseDown)
      }

      return () => {
        document.removeEventListener("mousedown", handleMouseDown)
      }
    }, [showEmoji])

    // Auto resize height
    useEffect(() => {
      const el = textareaRef.current
      if (!el) return

      el.style.height = "auto"
      const newHeight = Math.min(el.scrollHeight, maxHeight)
      el.style.height = newHeight + "px"

      // Enable scroll when content exceeds maxHeight
      if (el.scrollHeight <= maxHeight) {
        el.style.overflowY = "hidden"
      } else {
        el.style.overflowY = "auto"
      }
    }, [value, maxHeight])

    const insertEmoji = (emoji: string) => {
      const el = textareaRef.current
      if (!el) return

      const start = el.selectionStart
      const end = el.selectionEnd
      const newValue = value.substring(0, start) + emoji + value.substring(end)

      onChange(newValue)

      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + emoji.length
        el.focus()
      })
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Enter without Shift = Submit
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        onSubmit()
      }
      // Shift+Enter = New line (default behavior)
    }

    return (
      <div className={`relative flex-1 ${className}`}>
        <textarea
          ref={(node) => {
            textareaRef.current = node
            if (typeof ref === "function") ref(node)
            else if (ref) ref.current = node
          }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className="outline-none w-full pl-1 py-2.5 pr-24 font-medium resize-none bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            minHeight: "40px",
            maxHeight: `${maxHeight}px`,
          }}
        />

        {/* Action buttons (File & Emoji) */}
        <div
          ref={pickerRef}
          className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1"
        >
          {/* File attach button */}
          {onFileAttach && (
            <button
              type="button"
              tabIndex={-1}
              onClick={onFileAttach}
              className="!outline-none p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
            >
              <Paperclip size={20} />
            </button>
          )}

          {/* Emoji button */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowEmoji((prev) => !prev)}
            className="!outline-none p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
          >
            <Smile size={20} />
          </button>

          {showEmoji && (
            <div className="absolute bottom-full right-0 mb-2 z-50">
              <EmojiPicker.Root
                onEmojiSelect={(emoji) => {
                  if (typeof emoji === "object" && "emoji" in emoji) {
                    insertEmoji(emoji.emoji as string)
                    setShowEmoji(false)
                  }
                }}
                className="isolate flex h-[368px] w-80 flex-col bg-white border border-line rounded-lg shadow-lg"
              >
                <EmojiPicker.Search className="z-10 mx-2 mt-2 appearance-none rounded-df bg-slate-100 px-2.5 py-2 text-sm" />

                <EmojiPicker.Viewport className="relative flex-1 outline-hidden custom-scrollbar">
                  <EmojiPicker.Loading className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                    Loading…
                  </EmojiPicker.Loading>
                  <EmojiPicker.Empty className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                    No emoji found.
                  </EmojiPicker.Empty>

                  <EmojiPicker.List
                    className="select-none pb-1.5"
                    components={{
                      CategoryHeader: ({ category, ...props }) => (
                        <div
                          className="bg-white px-3 pt-3 pb-1.5 font-medium text-slate-600 text-xs"
                          {...props}
                        >
                          {category.label}
                        </div>
                      ),
                      Row: ({ children, ...props }) => (
                        <div className="scroll-my-1.5 px-1.5 flex gap-1" {...props}>
                          {children}
                        </div>
                      ),
                      Emoji: ({ emoji, ...props }) => (
                        <button
                          className="flex size-8 items-center justify-center rounded-md text-lg hover:bg-slate-100 data-[active]:bg-slate-100"
                          {...props}
                        >
                          {emoji.emoji}
                        </button>
                      ),
                    }}
                  />
                </EmojiPicker.Viewport>
              </EmojiPicker.Root>
            </div>
          )}
        </div>
      </div>
    )
  },
)

ChatTextarea.displayName = "ChatTextarea"
