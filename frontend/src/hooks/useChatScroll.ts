"use client"

import { useCallback, useEffect, useRef, useState } from "react"

// Hook quản lý scroll behavior trong chat
export function useChatScroll(messagesLength: number, loading: boolean) {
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
    const threshold = 150 // Tăng threshold để tránh false negative khi có message mới
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold
  }, [])

  // Handle scroll event với debounce
  const handleScroll = useCallback(() => {
    // Clear timeout cũ
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
    }

    // Debounce để tránh update state quá nhiều
    scrollTimeoutRef.current = setTimeout(() => {
      const isAtBottom = checkIfAtBottom()
      setShouldAutoScroll(isAtBottom)
      if (isAtBottom) setNewMessageCount(0)
      isScrollingRef.current = false
    }, 100)

    isScrollingRef.current = true
  }, [checkIfAtBottom])

  // Scroll to bottom - dùng scrollTop thay vì scrollIntoView để mượt hơn
  const scrollToBottom = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container) return

    // Dùng smooth scroll native
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    })

    setShouldAutoScroll(true)
    setNewMessageCount(0)
  }, [])

  // Track new messages
  useEffect(() => {
    const newLength = messagesLength
    const prevLength = prevMessagesLengthRef.current

    // Có message mới
    if (newLength > prevLength) {
      const diff = newLength - prevLength
      
      // Nếu không ở bottom → tăng counter
      if (!shouldAutoScroll) {
        setNewMessageCount((prev) => prev + diff)
      }
    }

    prevMessagesLengthRef.current = newLength
  }, [messagesLength, shouldAutoScroll])

  // Scroll instant khi load messages đầu tiên
  const scrollToBottomInstant = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container) return

    // Scroll instant không animation
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "instant",
    })
  }, [])

  // Auto-scroll khi có message mới (realtime hoặc optimistic)
  useEffect(() => {
    if (loading || isScrollingRef.current) return

    const prevLength = prevMessagesLengthRef.current
    const hasNewMessages = prevLength > 0 && messagesLength > prevLength

    // Không scroll nếu không có message mới
    if (!hasNewMessages) return

    const container = messagesContainerRef.current
    if (!container) return

    // Nếu shouldAutoScroll = true (user gửi message HOẶC đang ở bottom) → scroll
    if (shouldAutoScroll) {
      requestAnimationFrame(() => {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth",
        })
      })
    }
  }, [messagesLength, loading, shouldAutoScroll])

  // Cleanup timeout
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
