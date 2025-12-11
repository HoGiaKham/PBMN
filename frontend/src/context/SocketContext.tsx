// src/contexts/SocketContext.tsx
"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { io, Socket } from "socket.io-client"
import { type AuthenticatedUser } from "@/features/auth/types"
import { useSocketNotification } from "@/hooks/useSocketNotification"
import { getRuntimeConfig } from "@/lib/server"

type SocketContextType = {
  socket: Socket | null
  isConnected: boolean
  joinGroup: (groupId: string) => void
  leaveGroup: (groupId: string) => void
}

const SocketContext = createContext<SocketContextType | undefined>(undefined)

export function SocketProvider({
  user,
  children,
}: {
  user: AuthenticatedUser | null
  children: React.ReactNode
}) {
  const socketRef = useRef<Socket | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  useSocketNotification(socketRef?.current)

  useEffect(() => {
    if (!user) return
    const { API_BASE_URL } = getRuntimeConfig()

    const socket = io(`${API_BASE_URL}/notification`, {
      query: { userId: user.id },
      transports: ["websocket"],
    })

    socketRef.current = socket

    socket.on("connect", () => {
      setIsConnected(true)
    })

    socket.on("disconnect", () => {
      setIsConnected(false)
    })

    socket.on("reconnect", () => {
      setIsConnected(true)
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [user])

  const joinGroup = useCallback((groupId: string) => {
    socketRef.current?.emit("join", groupId)
  }, [])

  const leaveGroup = useCallback((groupId: string) => {
    socketRef.current?.emit("leave", groupId)
  }, [])

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        isConnected,
        joinGroup,
        leaveGroup,
      }}
    >
      {children}
    </SocketContext.Provider>
  )
}

export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider")
  }
  return context
}
