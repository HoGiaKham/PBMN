"use client"

import { useTheme } from "@/context/ThemeContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { useLogout } from "@/hooks/useLogout"
import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, ChevronsUpDown, HelpCircle, KeyRound, LogOut, ShieldCheck, UserRound } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import SidebarMenu from "./AppSidebarMenu"

export default function AppSidebar() {
  const { sidebarCollapsed } = useTheme()

  return (
    <aside
      className={clsx(
        "sidebar fixed group left-0 top-0 bottom-0 bg-white border-r border-line flex flex-col justify-between",
        "transition-all duration-300 ease-in-out",
        sidebarCollapsed
          ? "z-[102] w-[var(--sidebar-width-collapsed)]"
          : "z-[101] w-[var(--sidebar-width)]",
      )}
    >
      {/* Header + Logo */}
      <div className="h-[var(--header-height)] px-3 border-b border-line flex items-center justify-between overflow-hidden">
        <div className="h-full flex items-center space-x-2 overflow-hidden">
          <Link
            href="/"
            className="w-10 h-10 flex items-center justify-center bg-[#DDEBE1] rounded-md flex-shrink-0"
          >
            <Image
              src="/images/small-logo.png"
              alt="Company Logo"
              width={25}
              height={25}
              className="w-[25px] h-[25px] object-contain"
            />
          </Link>

          {/* Ẩn text logo khi collapsed */}
          <Link
            href="/"
            className={clsx(
              "relative font-poppins font-semibold text-primary text-[18px] tracking-tight leading-none whitespace-nowrap",
              sidebarCollapsed && "hidden group-hover:block",
            )}
          >
            SocialFlow
            <p className="absolute top-full left-0 w-[25px] h-[4px] rounded-full bg-primary mt-0.5"></p>
          </Link>
        </div>
      </div>

      {/* Body */}
      <div className={clsx(
        "flex-1 h-full overflow-y-auto",
        sidebarCollapsed ? "scrollbar-hide" : "custom-scrollbar"
      )}
      >
        <div className="pt-3 flex items-center px-3">
          <UserDropdown collapsed={sidebarCollapsed} />
        </div>

        {/* Section title */}
        {!sidebarCollapsed && (
          <div className="px-3 mt-4 relative">
            <div className="absolute z-[-1] left-0 right-0 top-1/2 -translate-y-1/2 w-full border-t border-dashed border-line" />
            <div className="min-w-max w-max border border-dashed border-line px-2.5 py-1.5 leading-none text-[0.7rem] font-semibold text-gray-500 bg-white rounded-df">
              <span className="relative top-[1px]">Main Menu</span>
            </div>
          </div>
        )}

        {/* Menu */}
        <div className="py-3 px-3">
          <SidebarMenu />
        </div>
      </div>

      {/* Toggle Button - Bottom */}
      <div className={clsx(
        "p-3 py-5 border-t border-line relative",
        !sidebarCollapsed && "pr-7"
      )}>
        <Link
          href="https://docs.phanbonmiennam.net"
          target="_blank"
          className={clsx(
            "hidden w-full rounded-md border border-line transition-all duration-300 flex items-center group",
            sidebarCollapsed
              ? "p-2 justify-center hover:bg-slate-100"
              : "p-1.5 py-2.5 gap-3  text-slate-700 justify-start hover:bg-slate-50 hover:text-primary hover:border-primary"
          )}
        >
          <span className={clsx(
            "flex items-center justify-center transition-all duration-300 text-slate-600",
            sidebarCollapsed && "group-hover:text-primary"
          )}>
            <HelpCircle size={20} />
          </span>
          {!sidebarCollapsed && (
            <span className="text-[0.85rem] font-semibold tracking-[-0.01em] leading-none truncate">
              Trung tâm hỗ trợ
            </span>
          )}
        </Link>
        {!sidebarCollapsed && (
          <div className="text-[0.75rem] font-semibold text-center flex gap-2 items-center justify-center text-slate-500 truncate text-nowrap">
            <ShieldCheck size={15} /> 
            <span className="leading-none">2025 SocialFlow · All rights reserved</span>
          </div>
        )}
        <ToggleSidebarButton />
      </div>
    </aside>
  )
}

/* ==== UserDropdown (ẩn info khi collapsed) ==== */
function UserDropdown({ collapsed }: { collapsed: boolean }) {
  const { currentUser } = useAuthStore()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const { logout } = useLogout({ redirectTo: "/login", clearAllStorage: false })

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
    router.push("/change-password")
  }
  const handleLogoutClick = async () => {
    setOpen(false)
    await logout()
  }

  return (
    <div
      className={clsx(
        "relative w-full rounded-md transition-all duration-300",
        collapsed
          ? "bg-black border border-black"
          : "bg-slate-50 p-2 border border-line"
      )}
      ref={dropdownRef}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "flex items-center text-left w-full transition-all duration-300 overflow-hidden",
          collapsed ? "justify-center p-0" : "justify-between gap-2.5 p-0"
        )}
      >
        {/* Avatar - luôn đứng yên ở vị trí */}
        <p className={clsx(
          "rounded-md overflow-hidden flex items-center justify-center bg-black text-white transition-all duration-300 flex-shrink-0",
          collapsed ? "w-[40px] h-[40px]" : "w-[38px] h-[38px]"
        )}>
          <UserRound size={collapsed ? 20 : 24} />
        </p>

        {/* Text info - bị cắt dần theo width */}
        <div className={clsx(
          "flex-1 flex flex-col justify-between gap-1.5 transition-all duration-300 overflow-hidden",
          collapsed ? "w-0" : "w-auto"
        )}>
          <p
            className="text-[14px] font-bold text-gray-900 leading-none truncate pt-0.5"
            title={currentUser?.fullName}
          >
            {currentUser?.fullName}
          </p>
          <p className="text-[14px] text-gray-500 font-medium leading-none truncate">
            {currentUser?.username}
          </p>
        </div>

        {/* Chevron - bị cắt dần theo width */}
        <div className={clsx(
          "transition-all duration-300 overflow-hidden",
          collapsed ? "w-0" : "w-auto"
        )}>
          <ChevronsUpDown size={19} className="text-gray-400" />
        </div>
      </button>

      {open && (
        <AnimatePresence>
          <motion.div
            key="dropdown"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className={clsx(
              "absolute mt-4 bg-white border border-line rounded-md shadow-lg z-50",
              collapsed
                ? "left-full ml-2 w-[280px]"
                : "left-0 right-0"
            )}
          >
            <div className="px-2 py-2 border-b border-line">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {currentUser?.roles?.map((role) => (
                  <p
                    key={role}
                    className="text-nowrap cursor-default text-xs font-medium leading-none py-1.5 px-2.5 border border-line rounded bg-gray-50 flex-shrink-0"
                  >
                    {role}
                  </p>
                ))}
              </div>
            </div>
            <ul className="py-1">
              <li>
                <button
                  onClick={handleChangePassword}
                  className="flex items-center w-full px-3 py-2 text-[0.8rem] font-semibold text-slate-700 hover:bg-gray-100 transition-colors duration-300"
                >
                  <KeyRound size={15} className="mr-3" />
                  Đổi mật khẩu
                </button>
              </li>
              <li>
                <button
                  onClick={handleLogoutClick}
                  className="flex items-center w-full px-3 py-2 text-[0.8rem] font-semibold text-slate-700 hover:bg-gray-100 hover:text-danger transition-colors duration-300"
                >
                  <LogOut size={15} className="mr-3" />
                  Đăng xuất
                </button>
              </li>
            </ul>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}

/* ==== Toggle Sidebar Button ==== */
function ToggleSidebarButton() {
  const { sidebarCollapsed, toggleSidebar } = useTheme()

  return (
    <button
      onClick={toggleSidebar}
      className={clsx(
        "rounded-full absolute top-1/2 right-0 bg-black text-white transition-all duration-300 w-[32px] h-[32px] translate-x-1/2 -translate-y-1/2 flex items-center justify-center gap-2",

      )}
    >
      <ArrowRight size={20} className={clsx(sidebarCollapsed ? "" : "rotate-180")} />
    </button>
  )
}
