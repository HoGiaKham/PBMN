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
    const threshold = 50 // Giảm threshold để sensitive hơn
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
      behavior: "smooth"
    })
    
    setShouldAutoScroll(true)
    setNewMessageCount(0)
  }, [])

  // Track new messages khi user không ở bottom
  useEffect(() => {
    const newLength = messagesLength
    const prevLength = prevMessagesLengthRef.current

    if (newLength > prevLength && !shouldAutoScroll) {
      const diff = newLength - prevLength
      setNewMessageCount(prev => prev + diff)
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
      behavior: "instant"
    })
  }, [])

  // Auto-scroll smooth CHỈ khi có message mới realtime (không dùng cho load đầu)
  useEffect(() => {
    if (loading || !shouldAutoScroll || isScrollingRef.current) return
    
    const prevLength = prevMessagesLengthRef.current
    const hasNewMessages = prevLength > 0 && messagesLength > prevLength
    
    // CHỈ scroll khi có message mới (realtime), không scroll khi load đầu tiên
    if (!hasNewMessages) return

    const container = messagesContainerRef.current
    if (!container) return

    // Smooth scroll cho message mới từ socket
    requestAnimationFrame(() => {
      if (checkIfAtBottom() || shouldAutoScroll) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth"
        })
      }
    })
  }, [messagesLength, loading, shouldAutoScroll, checkIfAtBottom])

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

