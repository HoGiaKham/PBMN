"use client"

import clsx from "clsx"
import { useRouter, useSearchParams } from "next/navigation"
import React from "react"
import { LuLink, LuDatabase, LuFacebook } from "react-icons/lu"

type TabKey = "telesales-flow-data" | "ladi-page" | "facebook-page"

interface MenuItem {
  id: TabKey
  title: string
  description: string
  icon: React.ReactNode
}

interface Props {
  activeTab?: TabKey
  onTabChange?: (tab: TabKey) => void
}

export default function DataSourceSidebar({ activeTab, onTabChange }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentTab = activeTab || (searchParams.get("tab") as TabKey) || "telesales-flow-data"

  const menuItems: MenuItem[] = [
    {
      id: "telesales-flow-data",
      title: "Nguồn dữ liệu",
      description: "Quản lý các nguồn dữ liệu telesales",
      icon: <LuDatabase className="w-4.5 h-4.5" />,
    },
    {
      id: "ladi-page",
      title: "Quản lý Ladi Page",
      description: "Quản lý các trang Ladi Page",
      icon: <LuLink className="w-4.5 h-4.5" />,
    },
    {
      id: "facebook-page",
      title: "Quản lý trang Facebook",
      description: "Quản lý trang Facebook",
      icon: <LuFacebook className="w-4.5 h-4.5" />,
    },
  ]

  const handleTabChange = (tab: TabKey) => {
    if (onTabChange) {
      onTabChange(tab)
    } else {
      const params = new URLSearchParams(searchParams.toString())
      params.set("tab", tab)
      router.push(`?${params.toString()}`)
    }
  }

  return (
    <div className="w-full h-full bg-white border-r border-line flex flex-col">
      {/* Title Section */}
      <div className="px-4 py-3 border-b border-line shrink-0">
        <h3 className="text-[0.825rem] font-bold text-slate-600 uppercase tracking-wide">
          Quản lý nguồn dữ liệu
        </h3>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const active = currentTab === item.id

          return (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={clsx(
                "w-full flex items-center gap-4 px-4 py-2 rounded-df text-left",
                "transition-[background-color,color] duration-200 ease-in-out",
                active ? "bg-primary text-white" : "text-slate-700 hover:bg-slate-100",
              )}
            >
              <span className="shrink-0 transition-colors duration-200 ease-in-out">
                {item.icon}
              </span>
              <div className="flex-1">
                <div className="font-semibold text-[0.8rem] transition-colors duration-200 ease-in-out">
                  {item.title}
                </div>
                <div
                  className={clsx(
                    "text-[0.7rem] transition-colors duration-200 ease-in-out",
                    active ? "text-white/80" : "text-slate-500",
                  )}
                >
                  {item.description}
                </div>
              </div>
            </button>
          )
        })}
      </nav>
    </div>
  )
}


