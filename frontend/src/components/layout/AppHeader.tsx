"use client"
import { useSocket } from "@/context/SocketContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { Mail } from "lucide-react"
import { useEffect, useState } from "react"
import SearchInput from "../common/form/SearchInput"
import AppNotification from "./AppNotification"

export default function AppHeader() {
  // const { sidebarCollapsed, toggleSidebar } = useTheme()
  const { currentUser } = useAuthStore()
  const { socket, isConnected } = useSocket()
  const [showNotificationAlert, setShowNotificationAlert] = useState(false)

  useEffect(() => {
    if (socket && isConnected && currentUser) {
      socket.emit("join", String(currentUser.id))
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
    <header className="fixed left-[var(--sidebar-width)] h-[var(--header-height)] right-0 flex justify-between px-content border-b border-line bg-white z-[999]">
      <div className="flex items-center">
        <SearchInput className="w-[400px]" />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="rounded-sm border border-line w-[36px] h-[36px] flex items-center justify-center"
        >
          <Mail size={18} className="text-gray-600" />
        </button>

        <AppNotification showAlert={showNotificationAlert} />
      </div>
    </header>
  )
}
