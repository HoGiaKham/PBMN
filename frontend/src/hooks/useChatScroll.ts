"use client"

import { useCallback, useEffect, useRef, useState } from "react"

// Hook quản lý scroll behavior trong chat
export function useChatScroll(
  messagesLength: number,
  loading: boolean,
  isFetchingNextPage?: boolean,
  justLoadedMore?: boolean,
) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true)
  const [newMessageCount, setNewMessageCount] = useState(0)
  const prevMessagesLengthRef = useRef(messagesLength)
  const isScrollingRef = useRef(false)
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Check if at bottom
  const checkIfAtBottom = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container) return true
    const threshold = 100
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold
  }, [])

  // Handle scroll event với debounce
  const handleScroll = useCallback(() => {
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
    }

    scrollTimeoutRef.current = setTimeout(() => {
      const isAtBottom = checkIfAtBottom()
      setShouldAutoScroll(isAtBottom)
      if (isAtBottom) setNewMessageCount(0)
      isScrollingRef.current = false
    }, 100)

    isScrollingRef.current = true
  }, [checkIfAtBottom])

  // Scroll smooth
  const scrollToBottom = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container) return

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    })

    setShouldAutoScroll(true)
    setNewMessageCount(0)
  }, [])

  // Scroll instant (dùng khi load đầu tiên)
  const scrollToBottomInstant = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container) return

    container.scrollTo({
      top: container.scrollHeight,
      behavior: "instant",
    })

    setShouldAutoScroll(true)
    setNewMessageCount(0)
  }, [])

  // Track new messages và auto-scroll
  // KHÔNG tự động scroll khi đang load more messages cũ
  useEffect(() => {
    const newLength = messagesLength
    const prevLength = prevMessagesLengthRef.current
    const hasNewMessages = newLength > prevLength

    if (hasNewMessages && prevLength > 0) {
      const diff = newLength - prevLength

      // SKIP scroll nếu đang load more hoặc vừa mới load more xong
      if (isFetchingNextPage || justLoadedMore) {
        prevMessagesLengthRef.current = newLength
        return
      }

      // Nếu shouldAutoScroll = true (đang ở bottom HOẶC user vừa gửi) → scroll
      if (shouldAutoScroll) {
        const container = messagesContainerRef.current
        if (container && !loading) {
          // KHÔNG check isScrollingRef - cho phép scroll ngay cả khi đang scroll
          requestAnimationFrame(() => {
            container.scrollTo({
              top: container.scrollHeight,
              behavior: "smooth",
            })
          })
        }
      } else {
        // Không ở bottom → show badge
        setNewMessageCount((prev) => prev + diff)
      }
    }

    prevMessagesLengthRef.current = newLength
  }, [messagesLength, shouldAutoScroll, loading, isFetchingNextPage, justLoadedMore])

  // Cleanup
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
      }
    }
  }, [])

  return {
    messagesEndRef,
    messagesContainerRef,
    newMessageCount,
    handleScroll,
    scrollToBottom,
    scrollToBottomInstant,
    setShouldAutoScroll,
    setNewMessageCount,
  }
}
