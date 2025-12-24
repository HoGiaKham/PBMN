"use client"
import { useSocket } from "@/context/SocketContext"
import { useTheme } from "@/context/ThemeContext"
import { useHeader } from "@/context/HeaderContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { useLogout } from "@/hooks/useLogout"
import clsx from "clsx"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import { useRouter } from "next/navigation"
import type { Route } from "next"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  LuKeyRound as KeyRound,
  LuLogOut as LogOut,
  LuMenu,
  LuSearch as Search,
  LuUserRound as UserRound,
} from "react-icons/lu"
import AppNotification from "./AppNotification"
import { type MenuItem, menuItems } from "./AppSidebarMenu"
import AppChat from "../common/chat-internal/AppChat"

export default function AppHeader() {
  const { sidebarCollapsed, sidebarMobileOpen, openSidebar, closeSidebar } = useTheme()
  const { currentUser } = useAuthStore()
  const { socket, isConnected } = useSocket()
  const { headerContent } = useHeader()
  const [showNotificationAlert, setShowNotificationAlert] = useState(false)
  const router = useRouter()
  const { logout } = useLogout({ redirectTo: "/login", clearAllStorage: false })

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
    router.push(href as Route)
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

  const handleToggleSidebar = () => {
    if (sidebarMobileOpen) {
      closeSidebar()
    } else {
      openSidebar()
    }
  }

  const handleMobileLogout = async () => {
    await logout()
  }

  return (
    <>
      <header
        className={clsx(
          "fixed h-[var(--header-height)] right-0 flex items-center justify-between px-content border-b border-line bg-white z-[103]",
          "transition-all duration-300 ease-in-out",
          sidebarCollapsed
            ? "lg:left-[var(--sidebar-width-collapsed)]"
            : "lg:left-[var(--sidebar-width)]",
          "left-0",
        )}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            type="button"
            onClick={handleToggleSidebar}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-line text-slate-700 hover:bg-slate-50 transition-colors lg:hidden"
            aria-label={sidebarMobileOpen ? "Đóng menu" : "Mở menu"}
          >
            <LuMenu size={18} />
          </button>

          <div className="hidden lg:flex items-center gap-2 flex-1 min-w-0">
            {headerContent ? (
              headerContent
            ) : (
              <div className="relative flex items-center border border-line rounded-df pl-2 py-2 h-[38px] max-h-[38px] bg-white transition-all duration-300 w-full max-w-[460px]">
                <Search className="w-5 h-5 mr-2 text-slate-500 shrink-0" />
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
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">


          <div className="flex items-center gap-2">
            <AppChat />

            <AppNotification showAlert={showNotificationAlert} />
          </div>

          <div className="block">
            <UserDropdown logout={logout} />
          </div>
        </div>
      </header>
    </>
  )
}

/* ==== UserDropdown for Header ==== */
function UserDropdown({ logout }: { logout: () => Promise<void> }) {
  const { currentUser } = useAuthStore()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const handleChangePassword = () => {
    setOpen(false)
    router.push("/change-password" as Route)
  }
  const handleLogoutClick = async () => {
    setOpen(false)
    await logout()
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center">
        <div className="w-[38px] h-[38px] rounded-df bg-gradient-to-br from-slate-700 to-slate-900 text-white flex items-center justify-center shrink-0 shadow-md">
          <UserRound size={20} />
        </div>
      </button>

      <MiniPresence isOpen={open} initialOpen={false}>
        {({ state, onTransitionEnd }) => (
          <div
            className={clsx(
              "presence-slide-top motion-item absolute right-0 mt-2 w-[260px] bg-white border border-line rounded-df shadow-lg z-50",
              {
                "presence-slide-top--enter": state === "enter",
                "presence-slide-top--exit": state === "exit",
              },
            )}
            onTransitionEnd={onTransitionEnd}
          >
            {/* User Info */}
            <div className="px-3 py-3 border-b border-line">
              <div className="flex items-center gap-2.5">
                <div className="w-[40px] h-[40px] rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <UserRound size={22} />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p
                    className="text-[14px] font-bold text-gray-900 leading-none truncate"
                    title={currentUser?.fullName}
                  >
                    {currentUser?.fullName}
                  </p>
                  <p className="text-[13px] text-gray-500 font-medium leading-none truncate mt-1.5">
                    {currentUser?.username}
                  </p>
                </div>
              </div>
              {/* Roles */}
              {currentUser?.roles && currentUser.roles.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto scrollbar-hide mt-2.5">
                  {currentUser.roles.map((role) => (
                    <span
                      key={role}
                      className="text-nowrap cursor-default text-xs font-medium leading-none py-1.5 px-2.5 border border-line rounded bg-gray-50 shrink-0"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Menu Items */}
            <ul className="py-1">
              <li>
                <button
                  onClick={handleChangePassword}
                  className="flex items-center w-full px-3 py-2.5 text-[0.85rem] font-semibold text-slate-700 hover:bg-gray-50 transition-colors duration-200"
                >
                  <KeyRound size={16} className="mr-3" />
                  Đổi mật khẩu
                </button>
              </li>
              <li>
                <button
                  onClick={handleLogoutClick}
                  className="flex items-center w-full px-3 py-2.5 text-[0.85rem] font-semibold text-slate-700 hover:bg-danger/10 hover:text-danger transition-colors duration-200"
                >
                  <LogOut size={16} className="mr-3" />
                  Đăng xuất
                </button>
              </li>
            </ul>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}
