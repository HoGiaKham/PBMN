"use client"

import React, { useRef, useEffect, forwardRef } from "react"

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
    {
      value = "",
      onChange,
      onSubmit,
      placeholder,
      disabled,
      maxHeight = 120,
      className = "",
    },
    ref,
  ) => {
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)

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

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Enter without Shift = Submit
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        onSubmit()
      }
      // Shift+Enter = New line (default behavior)
    }

    return (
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
        className={`outline-none w-full px-3 py-2.5 font-medium resize-none bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
        style={{
          minHeight: "40px",
          maxHeight: `${maxHeight}px`,
        }}
      />
    )
  },
)

ChatTextarea.displayName = "ChatTextarea"
