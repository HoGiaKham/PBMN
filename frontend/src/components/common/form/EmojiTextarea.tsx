"use client"

import React, { useState, useRef, useEffect } from "react"
import { Smile } from "lucide-react"
import { EmojiPicker } from "frimousse"
import { BaseTextarea, BaseTextareaProps } from "./BaseTextarea"

export type EmojiTextareaProps = BaseTextareaProps & {}

export const EmojiTextarea: React.FC<EmojiTextareaProps> = ({
  value = "",
  onChange,
  ...rest
}) => {
  const [showEmoji, setShowEmoji] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const pickerRef = useRef<HTMLDivElement | null>(null)

  // 📌 cơ chế click outside
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowEmoji(false)
      }
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setShowEmoji(false)
      }
    }

    if (showEmoji) {
      document.addEventListener("mousedown", handleMouseDown)
      document.addEventListener("touchstart", handleTouchStart)
    }

    return () => {
      document.removeEventListener("mousedown", handleMouseDown)
      document.removeEventListener("touchstart", handleTouchStart)
    }
  }, [showEmoji])

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current
    if (!el) return

    const start = el.selectionStart
    const end = el.selectionEnd
    const newValue =
      (value || "").substring(0, start) + emoji + (value || "").substring(end)

    onChange?.(newValue)

    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + emoji.length
      el.focus()
    })
  }

  return (
    <BaseTextarea
      ref={textareaRef}
      value={value}
      onChange={onChange}
      right={
        <div ref={pickerRef} className="relative flex items-center justify-center">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowEmoji((prev) => !prev)}
            className="!outline-none text-slate-500 hover:text-slate-700"
          >
            <Smile size={18} />
          </button>

          {showEmoji && (
            <div className="absolute top-full right-0 mt-2 z-50">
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
                        <div
                          className="scroll-my-1.5 px-1.5 flex gap-1"
                          {...props}
                        >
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
      }
      {...rest}
    />
  )
}
