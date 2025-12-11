"use client"

import React, { useState, useRef, useEffect } from "react"
import { LuSmile as Smile } from "react-icons/lu"
import { EmojiPicker } from "frimousse"
import { BaseTextInput } from "./BaseTextInput"
import type { BaseTextInputProps } from "./BaseTextInput"

export type EmojiTextInputProps = BaseTextInputProps & {}

export const EmojiTextInput: React.FC<EmojiTextInputProps> = ({
  value = "",
  onChange,
  ...rest
}) => {
  const [showEmoji, setShowEmoji] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pickerRef = useRef<HTMLDivElement | null>(null)

  // 📌 click outside để ẩn popup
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
    const el = inputRef.current
    if (!el) return
    const start = el.selectionStart ?? value.length
    const end = el.selectionEnd ?? value.length

    const newValue = (value || "").substring(0, start) + emoji + (value || "").substring(end)
    onChange?.(newValue)

    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = start + emoji.length
      el.focus()
    })
  }

  return (
    <div ref={pickerRef} className="relative inline-block w-full">
      <BaseTextInput
        ref={inputRef}
        value={value}
        onChange={onChange}
        right={
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowEmoji((prev) => !prev)}
            className="!outline-none text-slate-500 hover:text-slate-700"
          >
            <Smile size={18} />
          </button>
        }
        {...rest}
      />

      {showEmoji && (
        <div className="absolute top-full right-0 mt-2 z-50">
          <EmojiPicker.Root
            onEmojiSelect={(emoji) => {
              if (typeof emoji === "object" && "emoji" in emoji) {
                insertEmoji(emoji.emoji as string)
                setShowEmoji(false)
              }
            }}
            className="isolate flex h-[368px] w-80 flex-col bg-white border border-slate-200 rounded-lg shadow-lg"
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
  )
}
