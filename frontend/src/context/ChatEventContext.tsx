"use client"

/**
 * ChatEventContext
 * 
 * Context quản lý việc subscribe và dispatch các chat events từ WebSocket.
 * 
 * Kiến trúc:
 * 1. ChatEventProvider: Subscribe vào socket rooms theo channelIds
 * 2. Khi có event từ server → dispatch đến các listeners đã đăng ký
 * 3. Components dùng hooks (useChatMessage, useConversationUpdate, v.v.) để subscribe events
 * 
 * Flow:
 * Server emit event → Socket listener → Dispatch to registered callbacks → Component handlers
 * 
 * ⚠️ QUAN TRỌNG: ChatEventProvider phải wrap bởi SocketProvider
 * 
 * Cách dùng:
 * ```tsx
 * // 1. Wrap component tree
 * <ChatEventProvider channelIds={[1, 2, 3]}>
 *   <YourComponent />
 * </ChatEventProvider>
 * 
 * // 2. Subscribe events trong component
 * useChatMessage((message) => {
 *   console.log('New message:', message)
 * })
 * 
 * useConversationUpdate((conversation) => {
 *   console.log('Conversation updated:', conversation)
 * })
 * ```
 */

import { FacebookMessage } from "@/features/facebook/dto"
import { FacebookConversation } from "@/features/facebook/types"
import { Tag } from "@/features/conversation-tags/types/tag.types"
import React, { createContext, useCallback, useContext, useEffect, useRef } from "react"
import { useSocket } from "./SocketContext"

// ===========================
// Type Definitions
// ===========================

type ChatEventType =
  | "message:new"
  | "conversation:update"
  | "tag:assigned"
  | "tag:unassigned"

interface TagAssignedPayload {
  conversationId: number
  tag: Tag
}

interface TagUnassignedPayload {
  conversationId: number
  tagId: number
}

interface ChatEventMap {
  "message:new": FacebookMessage
  "conversation:update": FacebookConversation
  "tag:assigned": TagAssignedPayload
  "tag:unassigned": TagUnassignedPayload
}

type EventCallback<T extends ChatEventType> = (payload: ChatEventMap[T]) => void

interface ChatEventContextValue {
  subscribe: <T extends ChatEventType>(event: T, callback: EventCallback<T>) => () => void
}

// ===========================
// Context Setup
// ===========================

const ChatEventContext = createContext<ChatEventContextValue | null>(null)

interface ChatEventProviderProps {
  children: React.ReactNode
  channelIds: number[] // ⚠️ PHẢI STABLE - dùng useMemo/useRef ở parent để tránh re-subscribe
}

/**
 * ChatEventProvider
 * 
 * Provider quản lý việc join/leave socket rooms và dispatch events.
 * 
 * Hoạt động:
 * 1. Khi mount: Join vào các channel rooms (channel:${id})
 * 2. Subscribe các socket events: new_message, conversation_update, tag_assigned, tag_unassigned
 * 3. Khi có event → dispatch đến tất cả listeners đã đăng ký
 * 4. Khi unmount hoặc channelIds thay đổi: Cleanup (off events, leave rooms)
 * 
 * ⚠️ VẤN ĐỀ QUAN TRỌNG:
 * - channelIds PHẢI STABLE để tránh re-subscribe liên tục
 * - Nếu channelIds thay đổi reference mỗi render → useEffect chạy lại → leave/join lại
 * - Giải pháp: Dùng useMemo + ref ở parent component để stable hóa channelIds
 * 
 * @param channelIds - Danh sách channel IDs cần subscribe (MUST BE STABLE!)
 */
export function ChatEventProvider({ children, channelIds }: ChatEventProviderProps) {
  const { socket, joinGroup, leaveGroup } = useSocket()

  // Map lưu trữ các listeners theo event type
  // Structure: Map<eventType, Set<callback>>
  const listenersRef = useRef<Map<ChatEventType, Set<EventCallback<any>>>>(new Map())

  // Serialize channelIds để so sánh (sort để tránh thứ tự khác nhau)
  const channelIdsStr = JSON.stringify([...channelIds].sort())

  // Subscribe to socket events from backend
  // ⚠️ Chỉ chạy lại khi channelIdsStr thực sự thay đổi
  useEffect(() => {
    if (!socket || !channelIds || channelIds.length === 0) return

    console.log("[ChatEventProvider] 🔌 Subscribing to channels:", channelIds)

    // Handler cho tin nhắn mới
    const handleNewMessage = (message: FacebookMessage) => {
      const listeners = listenersRef.current.get("message:new")
      if (listeners) {
        listeners.forEach((callback) => callback(message))
      }
    }

    // Handler cho conversation update
    const handleConversationUpdate = (conversation: FacebookConversation) => {
      const listeners = listenersRef.current.get("conversation:update")
      if (listeners) {
        listeners.forEach((callback) => callback(conversation))
      }
    }

    // Handler cho tag assigned
    const handleTagAssigned = (payload: TagAssignedPayload) => {
      const listeners = listenersRef.current.get("tag:assigned")
      if (listeners) {
        listeners.forEach((callback) => callback(payload))
      }
    }

    // Handler cho tag unassigned
    const handleTagUnassigned = (payload: TagUnassignedPayload) => {
      const listeners = listenersRef.current.get("tag:unassigned")
      if (listeners) {
        listeners.forEach((callback) => callback(payload))
      }
    }

    // Join channel-specific room để nhận events
    // Tất cả events (message, conversation, tags) đều đi qua cùng channel group
    channelIds.forEach((channelId) => {
      const roomId = `channel:${channelId}`
      joinGroup(roomId)

      // Subscribe to socket events
      socket.on(`channel:${channelId}:new_message`, handleNewMessage)
      socket.on(`channel:${channelId}:conversation_update`, handleConversationUpdate)
      socket.on(`channel:${channelId}:tag_assigned`, handleTagAssigned)
      socket.on(`channel:${channelId}:tag_unassigned`, handleTagUnassigned)
    })

    // Cleanup: Unsubscribe và leave rooms khi component unmount hoặc channelIds thay đổi
    return () => {
      console.log("[ChatEventProvider] 🔌 Unsubscribing from channels:", channelIds)
      channelIds.forEach((channelId) => {
        const roomId = `channel:${channelId}`

        // Remove socket event listeners
        socket.off(`channel:${channelId}:new_message`, handleNewMessage)
        socket.off(`channel:${channelId}:conversation_update`, handleConversationUpdate)
        socket.off(`channel:${channelId}:tag_assigned`, handleTagAssigned)
        socket.off(`channel:${channelId}:tag_unassigned`, handleTagUnassigned)

        // Leave socket room
        leaveGroup(roomId)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, channelIdsStr]) // Chỉ depend vào channelIdsStr, không depend vào channelIds

  // Subscribe method for child components
  const subscribe = useCallback(
    <T extends ChatEventType>(event: T, callback: EventCallback<T>): (() => void) => {
      // Add callback to listeners
      if (!listenersRef.current.has(event)) {
        listenersRef.current.set(event, new Set())
      }
      listenersRef.current.get(event)!.add(callback)

      // Return unsubscribe function
      return () => {
        listenersRef.current.get(event)?.delete(callback)
      }
    },
    [],
  )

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

  return <ChatEventContext.Provider value={value}>{children}</ChatEventContext.Provider>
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
 * Hook để lắng nghe tag assigned
 * Auto cleanup khi component unmount
 *
 * @example
 * useTagAssigned((payload) => {
 *   console.log("Tag assigned:", payload.tag)
 *   // Update conversation với tag mới
 * })
 */
export function useTagAssigned(callback: EventCallback<"tag:assigned">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("tag:assigned", callback)
    return unsubscribe
  }, [callback, subscribe])
}

/**
 * Hook để lắng nghe tag unassigned
 * Auto cleanup khi component unmount
 *
 * @example
 * useTagUnassigned((payload) => {
 *   console.log("Tag unassigned:", payload.tagId)
 *   // Xóa tag khỏi conversation
 * })
 */
export function useTagUnassigned(callback: EventCallback<"tag:unassigned">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("tag:unassigned", callback)
    return unsubscribe
  }, [callback, subscribe])
}

/**
 * Hook tổng hợp để lắng nghe tất cả chat events
 *
 * @example
 * useChatEvents({
 *   onNewMessage: (message) => {...},
 *   onConversationUpdate: (conversation) => {...},
 *   onTagAssigned: (payload) => {...},
 *   onTagUnassigned: (payload) => {...}
 * })
 */
export function useChatEvents(handlers: {
  onNewMessage?: EventCallback<"message:new">
  onConversationUpdate?: EventCallback<"conversation:update">
  onTagAssigned?: EventCallback<"tag:assigned">
  onTagUnassigned?: EventCallback<"tag:unassigned">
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

    if (handlers.onTagAssigned) {
      unsubscribes.push(subscribe("tag:assigned", handlers.onTagAssigned))
    }

    if (handlers.onTagUnassigned) {
      unsubscribes.push(subscribe("tag:unassigned", handlers.onTagUnassigned))
    }

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe())
    }
  }, [
    handlers.onNewMessage,
    handlers.onConversationUpdate,
    handlers.onTagAssigned,
    handlers.onTagUnassigned,
    subscribe,
  ])
}
