"use client"

import clsx from "clsx"
import { useRouter, useSearchParams } from "next/navigation"
import { BsDiagram3, BsListCheck } from "react-icons/bs"

type TabKey = "task-activity" | "task-status"

interface MenuItem {
  id: TabKey
  title: string
  description: string
  icon: typeof BsDiagram3
}

interface Props {
  activeTab?: TabKey
  onTabChange?: (tab: TabKey) => void
}

export default function TelesaleSidebar({ activeTab, onTabChange }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentTab = activeTab || (searchParams.get("tab") as TabKey) || "task-activity"

  const menuItems: MenuItem[] = [
    {
      id: "task-activity",
      title: "Quy trình xử lý",
      description: "Quản lý quy trình và trạng thái",
      icon: BsDiagram3,
    },
    {
      id: "task-status",
      title: "Trạng thái nhiệm vụ",
      description: "Quản lý trạng thái telesale",
      icon: BsListCheck,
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
      <div className="px-4 py-3 border-b border-line flex-shrink-0">
        <h3 className="text-[0.825rem] font-bold text-slate-600 uppercase tracking-wide">
          Telesale
        </h3>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon
          const active = currentTab === item.id

          return (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={clsx(
                "w-full flex items-center gap-4 px-4 py-2 rounded-df transition-colors text-left",
                active
                  ? "bg-primary text-white"
                  : "text-slate-700 hover:bg-slate-100",
              )}
            >
              <Icon className="w-4.5 h-4.5 flex-shrink-0" />
              <div>
                <div className="font-semibold text-[0.85rem]">{item.title}</div>
                <div
                  className={clsx(
                    "text-[0.7rem]",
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

