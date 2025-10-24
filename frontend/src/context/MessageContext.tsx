"use client"

import { MessageWithStatus } from "@/hooks/useSendMessage"
import { createContext, ReactNode, useCallback, useContext, useState } from "react"

interface MessageContextType {
  // Shared state
  sending: boolean
  optimisticMessages: MessageWithStatus[]
  
  // Shared actions
  setOptimisticMessages: (messages: MessageWithStatus[] | ((prev: MessageWithStatus[]) => MessageWithStatus[])) => void
  setSending: (sending: boolean) => void
  
  // Message handlers
  onOptimisticAdd: (msg: MessageWithStatus) => void
  onOptimisticUpdate: (tempId: string, updates: Partial<MessageWithStatus>) => void
  onOptimisticRemove: (tempId: string) => void
  
  // Clear state
  clearOptimisticMessages: () => void
}

const MessageContext = createContext<MessageContextType | undefined>(undefined)

interface MessageProviderProps {
  children: ReactNode
}

export function MessageProvider({ children }: MessageProviderProps) {
  const [sending, setSending] = useState(false)
  const [optimisticMessages, setOptimisticMessages] = useState<MessageWithStatus[]>([])

  const onOptimisticAdd = useCallback((msg: MessageWithStatus) => {
    setOptimisticMessages((prev) => [...prev, msg])
  }, [])

  const onOptimisticUpdate = useCallback((
    tempId: string, 
    updates: Partial<MessageWithStatus>
  ) => {
    setOptimisticMessages((prev) =>
      prev.map((msg) => 
        msg.tempId === tempId 
          ? { ...msg, ...updates } 
          : msg
      )
    )
  }, [])

  const onOptimisticRemove = useCallback((tempId: string) => {
    setOptimisticMessages((prev) => prev.filter((msg) => msg.tempId !== tempId))
  }, [])

  const clearOptimisticMessages = useCallback(() => {
    setOptimisticMessages([])
  }, [])

  const value: MessageContextType = {
    sending,
    optimisticMessages,
    setOptimisticMessages,
    setSending,
    onOptimisticAdd,
    onOptimisticUpdate,
    onOptimisticRemove,
    clearOptimisticMessages,
  }

  return (
    <MessageContext.Provider value={value}>
      {children}
    </MessageContext.Provider>
  )
}

export function useMessageContext() {
  const context = useContext(MessageContext)
  if (context === undefined) {
    throw new Error('useMessageContext must be used within a MessageProvider')
  }
  return context
}
