"use client"

import { FacebookMessage } from "@/features/facebook/types"
import { FacebookConversation } from "@/features/facebook/types"
import React, { createContext, useCallback, useContext, useEffect, useRef } from "react"
import { useSocket } from "./SocketContext"

// ===========================
// Type Definitions
// ===========================

type ChatEventType = "message:new" | "conversation:update"

interface ChatEventMap {
  "message:new": FacebookMessage
  "conversation:update": FacebookConversation
}

type EventCallback<T extends ChatEventType> = (payload: ChatEventMap[T]) => void

interface ChatEventContextValue {
  subscribe: <T extends ChatEventType>(
    event: T,
    callback: EventCallback<T>
  ) => () => void
}

// ===========================
// Context Setup
// ===========================

const ChatEventContext = createContext<ChatEventContextValue | null>(null)

interface ChatEventProviderProps {
  children: React.ReactNode
  channelIds: number[]
}

export function ChatEventProvider({ children, channelIds }: ChatEventProviderProps) {
  const { socket, joinGroup, leaveGroup } = useSocket()

  // Use Map + Set for efficient event management
  const listenersRef = useRef<Map<ChatEventType, Set<EventCallback<any>>>>(new Map())
  
  // Memoize channelIds as string to avoid unnecessary re-subscriptions
  const channelIdsStr = JSON.stringify([...channelIds].sort())

  // Subscribe to socket events from backend
  useEffect(() => {
    if (!socket || !channelIds || channelIds.length === 0) return

    console.log('[ChatEventProvider] Subscribing to channels:', channelIds)

    const handleNewMessage = (message: FacebookMessage) => {
      const listeners = listenersRef.current.get("message:new")
      if (listeners) {
        listeners.forEach(callback => callback(message))
      }
    }

    const handleConversationUpdate = (conversation: FacebookConversation) => {
      const listeners = listenersRef.current.get("conversation:update")
      if (listeners) {
        listeners.forEach(callback => callback(conversation))
      }
    }

    // Join channel-specific room để nhận events
    channelIds.forEach(channelId => {
      const roomId = `channel:${channelId}`
      joinGroup(roomId)

      // Subscribe to socket events
      socket.on(`channel:${channelId}:new_message`, handleNewMessage)
      socket.on(`channel:${channelId}:conversation_update`, handleConversationUpdate)
    })

    // Cleanup socket listeners when channelId changes or unmount
    return () => {
      console.log('[ChatEventProvider] Unsubscribing from channels:', channelIds)
      channelIds.forEach(channelId => {
        const roomId = `channel:${channelId}`
        
        socket.off(`channel:${channelId}:new_message`, handleNewMessage)
        socket.off(`channel:${channelId}:conversation_update`, handleConversationUpdate)

        leaveGroup(roomId)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, channelIdsStr, joinGroup, leaveGroup])

  // Subscribe method for child components
  const subscribe = useCallback(<T extends ChatEventType>(
    event: T,
    callback: EventCallback<T>
  ): (() => void) => {
    // Add callback to listeners
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set())
    }
    listenersRef.current.get(event)!.add(callback)

    // Return unsubscribe function
    return () => {
      listenersRef.current.get(event)?.delete(callback)
    }
  }, [])

  // Cleanup all listeners on unmount
  useEffect(() => {
    const listeners = listenersRef.current
    return () => {
      listeners.clear()
    }
  }, [])

  const value: ChatEventContextValue = {
    subscribe,
  }

  return (
    <ChatEventContext.Provider value={value}>
      {children}
    </ChatEventContext.Provider>
  )
}

// ===========================
// Custom Hooks (Public API)
// ===========================

/**
 * Hook để sử dụng ChatEventContext
 * @throws Error nếu sử dụng ngoài ChatEventProvider
 */
function useChatEventContext() {
  const context = useContext(ChatEventContext)
  if (!context) {
    throw new Error("useChatEventContext must be used within ChatEventProvider")
  }
  return context
}

/**
 * Hook để lắng nghe tin nhắn mới
 * Auto cleanup khi component unmount
 * 
 * @example
 * useChatMessage((message) => {
 *   console.log("New message:", message)
 *   setMessages(prev => [...prev, message])
 * })
 */
export function useChatMessage(callback: EventCallback<"message:new">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("message:new", callback)
    return unsubscribe
  }, [callback, subscribe])
}

/**
 * Hook để lắng nghe cập nhật conversation
 * Auto cleanup khi component unmount
 * 
 * @example
 * useConversationUpdate((conversation) => {
 *   console.log("Conversation updated:", conversation)
 *   updateConversationInList(conversation)
 * })
 */
export function useConversationUpdate(callback: EventCallback<"conversation:update">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("conversation:update", callback)
    return unsubscribe
  }, [callback, subscribe])
}

/**
 * Hook tổng hợp để lắng nghe cả message và conversation update
 * 
 * @example
 * useChatEvents({
 *   onNewMessage: (message) => {...},
 *   onConversationUpdate: (conversation) => {...}
 * })
 */
export function useChatEvents(handlers: {
  onNewMessage?: EventCallback<"message:new">
  onConversationUpdate?: EventCallback<"conversation:update">
}) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribes: (() => void)[] = []

    if (handlers.onNewMessage) {
      unsubscribes.push(subscribe("message:new", handlers.onNewMessage))
    }

    if (handlers.onConversationUpdate) {
      unsubscribes.push(subscribe("conversation:update", handlers.onConversationUpdate))
    }

    return () => {
      unsubscribes.forEach(unsubscribe => unsubscribe())
    }
  }, [handlers.onNewMessage, handlers.onConversationUpdate, subscribe])
}

