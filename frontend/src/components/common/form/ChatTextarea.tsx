"use client"

import React, { useState, useRef, useEffect, forwardRef } from "react"
import { Smile } from "lucide-react"
import { EmojiPicker } from "frimousse"

interface ChatTextareaProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder?: string
  disabled?: boolean
  maxHeight?: number
  className?: string
}

export const ChatTextarea = forwardRef<HTMLTextAreaElement, ChatTextareaProps>(
  (
    { value = "", onChange, onSubmit, placeholder, disabled, maxHeight = 120, className = "" },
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

      // Hide scrollbar when content fits in maxHeight
      if (el.scrollHeight <= maxHeight) {
        el.style.overflow = "hidden"
      } else {
        el.style.overflow = "auto"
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
          className="w-full px-4 py-2.5 pr-12 border border-line rounded-full font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none custom-scrollbar bg-white"
          style={{
            minHeight: "40px",
            maxHeight: `${maxHeight}px`,
          }}
        />

        {/* Emoji button */}
        <div ref={pickerRef} className="absolute right-3 top-1/2 -translate-y-1/2">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowEmoji((prev) => !prev)}
            className="!outline-none text-slate-500 hover:text-slate-700 p-1 rounded-full hover:bg-slate-100 transition-colors"
          >
            <Smile size={18} />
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
