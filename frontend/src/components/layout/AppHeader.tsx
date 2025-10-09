"use client"
import { useSocket } from "@/context/SocketContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { Mail, Menu } from "lucide-react"
import { useEffect, useState } from "react"
import SearchInput from "../common/form/SearchInput"
import AppNotification from "./AppNotification"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"

export default function AppHeader() {
  const { sidebarCollapsed, toggleSidebar } = useTheme()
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
    <>
      <header
        className={clsx(
          "fixed h-[var(--header-height)] right-0 flex justify-between px-content border-b border-line bg-white z-[101] transition-all duration-300",
          sidebarCollapsed
            ? "left-[var(--sidebar-width-collapsed)]"
            : "left-[var(--sidebar-width)]",
        )}
      >
        <div className="flex items-center gap-2">
          <button onClick={toggleSidebar} className="border border-line rounded-full p-2">
            <Menu size={18} className="text-gray-600" />
          </button>
          <div className="flex items-center">
            <SearchInput className="w-[400px]" />
          </div>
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
    </>
  )
}
