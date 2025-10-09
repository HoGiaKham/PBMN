"use client"

import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { useLogout } from "@/hooks/useLogout"
import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronsUpDown, KeyRound, LogOut, UserRound } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import SidebarMenu from "./AppSidebarMenu"
import { useTheme } from "@/context/ThemeContext"

export default function AppSidebar() {
  const { sidebarCollapsed } = useTheme()

  return (
    <aside
      className={clsx(
        "sidebar fixed group left-0 top-0 bottom-0 bg-white border-r border-line flex flex-col justify-between transition-all duration-300",
        sidebarCollapsed
          ? "z-[102] w-[var(--sidebar-width-collapsed)] hover:w-[var(--sidebar-width)]"
          : "z-[101] w-[var(--sidebar-width)] ",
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
      <div className="flex-1 h-full overflow-y-auto custom-scrollbar">
        <div className="h-[84px] flex items-center px-3">
          <UserDropdown collapsed={sidebarCollapsed} />
        </div>

        {/* Section title */}
        {!sidebarCollapsed && (
          <div className="px-3 mt-4 relative">
            <div className="absolute z-[-1] left-0 right-0 top-1/2 -translate-y-1/2 w-full border-t border-dashed border-line" />
            <div className="min-w-max w-max border border-dashed border-line px-2.5 py-1.5 leading-none text-sm font-semibold text-gray-500 bg-white rounded-df">
              <span className="relative top-[1px]">Main Menu</span>
            </div>
          </div>
        )}

        {/* Menu */}
        <div className={clsx("py-3 px-3", sidebarCollapsed && "")}>
          <SidebarMenu />
        </div>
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
        "relative w-full transition-all duration-300",
        collapsed
          ? "p-0 border-line group-hover:bg-slate-50 group-hover:p-2 group-hover:border group-hover:border-line group-hover:rounded-md"
          : "bg-slate-50 p-2 border border-line rounded-md",
      )}
      ref={dropdownRef}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center text-left w-full justify-between gap-2.5"
      >
        <div className="flex-1 flex items-center gap-2.5">
          <p className="w-[38px] h-[38px] rounded-md overflow-hidden flex items-center justify-center bg-black text-white">
            <UserRound size={24} />
          </p>

          {/* Ẩn thông tin khi collapsed */}
          <div
            className={clsx(
              "max-h-[40px] flex flex-col justify-between gap-1.5",
              collapsed && "hidden group-hover:flex",
            )}
          >
            <p
              className="text-[14px] font-bold text-gray-900 leading-none truncate max-w-[140px] pt-0.5"
              title={currentUser?.fullName}
            >
              {currentUser?.fullName}
            </p>
            <p className="text-[14px] text-gray-500 font-medium leading-none">
              {currentUser?.username}
            </p>
          </div>
        </div>
        <ChevronsUpDown
          size={19}
          className={clsx("text-gray-400", collapsed && "hidden group-hover:block")}
        />
      </button>

      {open && (
        <AnimatePresence>
          <motion.div
            key="dropdown"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute left-0 right-0 mt-4 bg-white border border-line rounded-md shadow-md z-50"
          >
            <div className="flex items-center flex-wrap gap-1.5 px-4 border-b border-line py-4">
              {currentUser?.roles?.map((role) => (
                <p
                  key={role}
                  className="text-nowrap max-w-full text-ellipsis overflow-hidden cursor-default text-xs font-medium leading-none py-1.5 px-2.5 border-line border rounded"
                >
                  {role}
                </p>
              ))}
            </div>
            <ul className="py-1">
              <li>
                <button
                  onClick={handleChangePassword}
                  className="flex items-center w-full px-4 py-2 text-[15px] font-medium text-gray-900 hover:bg-gray-100"
                >
                  <KeyRound size={18} className="mr-3" />
                  Đổi mật khẩu
                </button>
              </li>
              <li>
                <button
                  onClick={handleLogoutClick}
                  className="flex items-center w-full px-4 py-2 text-[15px] font-medium text-gray-900 hover:bg-gray-100"
                >
                  <LogOut size={18} className="mr-3" />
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
