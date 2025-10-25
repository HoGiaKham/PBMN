"use client"
import { useSocket } from "@/context/SocketContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { LuMail as Mail, LuSearch as Search } from "react-icons/lu"
import { useEffect, useMemo, useState } from "react"
import AppNotification from "./AppNotification"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"
import { menuItems, MenuItem } from "./AppSidebarMenu"
import { useRouter } from "next/navigation"

export default function AppHeader() {
  const { sidebarCollapsed } = useTheme()
  const { currentUser } = useAuthStore()
  const { socket, isConnected } = useSocket()
  const [showNotificationAlert, setShowNotificationAlert] = useState(false)
  const router = useRouter()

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

  // Flatten menu items để search
  const searchablePages = useMemo(() => {
    const permissions = currentUser?.permissions || []
    const flattenItems = (
      items: MenuItem[],
    ): Array<{ label: string; href: string; permission?: string }> => {
      const result: Array<{ label: string; href: string; permission?: string }> = []

      for (const item of items) {
        if (item.children) {
          result.push(...flattenItems(item.children))
        } else if (item.href) {
          result.push({ label: item.label, href: item.href, permission: item.permission })
        }
      }

      return result
    }

    const allPages = flattenItems(menuItems)
    // Filter theo permission
    return allPages.filter((page) => !page.permission || permissions.includes(page.permission))
  }, [currentUser?.permissions])

  const [searchQuery, setSearchQuery] = useState("")
  const [suggestions, setSuggestions] = useState<Array<{ label: string; href: string }>>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)

  useEffect(() => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      const filtered = searchablePages
        .filter((page) => page.label.toLowerCase().includes(query))
        .slice(0, 5) // Chỉ hiển thị 5 gợi ý

      setSuggestions(filtered)
      setShowSuggestions(filtered.length > 0)
    } else {
      setSuggestions([])
      setShowSuggestions(false)
    }
    setSelectedIndex(-1)
  }, [searchQuery, searchablePages])

  const handleSearch = (value: string) => {
    setSearchQuery(value)
  }

  const handleSelectSuggestion = (href: string) => {
    router.push(href)
    setSearchQuery("")
    setShowSuggestions(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : prev))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (selectedIndex >= 0 && suggestions[selectedIndex]) {
        handleSelectSuggestion(suggestions[selectedIndex].href)
      } else if (suggestions.length > 0) {
        handleSelectSuggestion(suggestions[0].href)
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false)
    }
  }

  return (
    <>
      <header
        className={clsx(
          "fixed h-[var(--header-height)] right-0 flex justify-between px-content border-b border-line bg-white z-[101]",
          "transition-all duration-300 ease-in-out",
          sidebarCollapsed
            ? "left-[var(--sidebar-width-collapsed)]"
            : "left-[var(--sidebar-width)]",
        )}
      >
        <div className="flex items-center gap-2 relative">
          <div className="relative flex items-center border border-line rounded-df pl-2 py-2 h-[38px] max-h-[38px] bg-white transition-all duration-300 w-[400px]">
            <Search className="w-5 h-5 mr-2 text-slate-500 flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => searchQuery && setShowSuggestions(suggestions.length > 0)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              placeholder="Tìm kiếm trang..."
              className="flex-1 border-none outline-none bg-transparent font-medium placeholder:font-semibold text-[0.85rem]"
            />

            {/* Suggestions Dropdown */}
            {showSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-line rounded-df shadow-lg max-h-[300px] overflow-y-auto z-50">
                {suggestions.map((suggestion, index) => (
                  <button
                    key={suggestion.href}
                    type="button"
                    onClick={() => handleSelectSuggestion(suggestion.href)}
                    className={clsx(
                      "w-full text-left px-3 py-2.5 text-[0.85rem] font-medium transition-colors",
                      index === selectedIndex
                        ? "bg-primary-bg text-primary"
                        : "text-gray-700 hover:bg-slate-50",
                    )}
                  >
                    {suggestion.label}
                  </button>
                ))}
              </div>
            )}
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
