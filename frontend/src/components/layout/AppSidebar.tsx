"use client"

import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"
import Image from "next/image"
import Link from "next/link"
import SidebarMenu from "./AppSidebarMenu"
import { MdOutlineKeyboardDoubleArrowLeft } from "react-icons/md"

export default function AppSidebar() {
  const { sidebarCollapsed, sidebarMobileOpen, closeSidebar } = useTheme()

  return (
    <>
      {sidebarMobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          className="fixed inset-0 bg-black/35 backdrop-blur-[1px] z-[100] lg:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={clsx(
          "sidebar fixed group left-0 top-0 h-screen bg-white border-r border-line flex flex-col justify-between",
          "transition-all duration-300 ease-in-out shadow-lg lg:shadow-none",
          "w-[82vw] max-w-[340px] sm:w-[320px] sm:max-w-[360px]",
          sidebarCollapsed
            ? "lg:z-[102] lg:w-[var(--sidebar-width-collapsed)]"
            : "lg:z-[101] lg:w-[var(--sidebar-width)]",
          sidebarMobileOpen ? "translate-x-0" : "-translate-x-[105%]",
          "lg:translate-x-0 z-[101]",
        )}
      >
        {/* Header + Logo */}
        <div className="h-[var(--header-height)] px-3 border-b border-line flex items-center justify-between overflow-hidden">
          <div className="h-full flex items-center space-x-2 overflow-hidden">
            <Link
              href="/"
              className="w-10 h-10 flex items-center justify-center bg-[#DDEBE1] rounded-md shrink-0"
              onClick={closeSidebar}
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
              onClick={closeSidebar}
            >
              SocialFlow
              <p className="absolute top-full left-0 w-[25px] h-[4px] rounded-full bg-primary mt-0.5"></p>
            </Link>
          </div>
        </div>

        {/* Body */}
        <div
          className={clsx(
            "flex-1 h-full overflow-y-auto overflow-x-hidden",
            sidebarCollapsed ? "scrollbar-hide" : "custom-scrollbar",
          )}
        >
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

        {/* Footer */}
        <div className="border-t border-line">
          {/* Toggle Button */}
          <div className="px-3 py-3">
            <ToggleSidebarButton />
          </div>
        </div>
      </aside>
    </>
  )
}

/* ==== Toggle Sidebar Button ==== */
function ToggleSidebarButton() {
  const { sidebarCollapsed, toggleSidebar } = useTheme()

  return (
    <button
      onClick={toggleSidebar}
      className={clsx(
        "w-full rounded-df bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 hover:from-slate-700 hover:via-slate-800 hover:to-slate-700 text-white transition-all duration-300 flex items-center justify-center shadow-sm hover:shadow-md active:scale-[0.98]",
        sidebarCollapsed ? "h-[40px]" : "h-[42px]",
      )}
    >
      <MdOutlineKeyboardDoubleArrowLeft
        size={22}
        className={clsx(
          "transition-transform duration-300",
          sidebarCollapsed ? "rotate-180" : "rotate-0",
        )}
      />
    </button>
  )
}
