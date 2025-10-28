"use client"

import { EmojiPicker } from "frimousse"
import { useState, useEffect, useRef } from "react"
import { LuSmile as Smile } from "react-icons/lu"

interface EmojiPickerButtonProps {
  onEmojiSelect: (emoji: string) => void
}

export function EmojiPickerButton({ onEmojiSelect }: EmojiPickerButtonProps) {
  const [showEmoji, setShowEmoji] = useState(false)
  const emojiPickerRef = useRef<HTMLDivElement>(null)

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmoji(false)
      }
    }

    if (showEmoji) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showEmoji])

  return (
    <div className="relative" ref={emojiPickerRef}>
      <button
        type="button"
        onClick={() => setShowEmoji((prev) => !prev)}
        className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
        title="Chọn emoji"
      >
        <Smile size={20} />
      </button>

      {showEmoji && (
        <div className="absolute bottom-full right-0 mb-2 z-50">
          <EmojiPicker.Root
            onEmojiSelect={(emoji) => {
              if (typeof emoji === "object" && "emoji" in emoji) {
                onEmojiSelect(emoji.emoji as string)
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
  )
}

