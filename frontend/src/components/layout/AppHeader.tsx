"use client"
import { useSocket } from "@/context/SocketContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { Mail } from "lucide-react"
import { useEffect, useState } from "react"
import SearchInput from "../common/input/SearchInput"
import AppNotification from "./AppNotification"

export default function AppHeader() {
  const { currentUser } = useAuthStore()
  const { socket, isConnected } = useSocket()
  const [showNotificationAlert, setShowNotificationAlert] = useState(false)

  useEffect(() => {
    if (socket && isConnected && currentUser) {
      socket.emit("join", String(currentUser.id)) // 👈 join vào room theo userId
    }
  }, [socket, isConnected, currentUser])

  useEffect(() => {
    if (!socket) return

    const handleMessage = () => {
      setShowNotificationAlert(true)
    }

    socket.on("notify", handleMessage)
    return () => {
      socket.off("notify", handleMessage)
    }
  }, [socket])

  return (
    <header className="fixed left-[250px] h-[72px] right-0 flex justify-between px-6 border-b border-line bg-white z-[999]">
      <div className="flex items-center space-x-4">
        <SearchInput className="w-[400px]" />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className="rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow"
        >
          <Mail size={20} className="text-gray-700" />
        </button>

        <AppNotification showAlert={showNotificationAlert} />
      </div>
    </header>
  )
}
