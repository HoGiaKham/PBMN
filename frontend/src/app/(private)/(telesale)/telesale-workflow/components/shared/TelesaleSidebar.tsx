"use client"

import clsx from "clsx"
import { useRouter, useSearchParams } from "next/navigation"
import React from "react"
import { BsDiagram3, BsLightningCharge } from "react-icons/bs"
import { IoSettingsOutline } from "react-icons/io5"
import { LuDatabase } from "react-icons/lu"
import { SlSocialFacebook } from "react-icons/sl"
import { TiFlowSwitch } from "react-icons/ti"

type TabKey =
  | "task-activity"
  | "task-status"
  | "task-action"
  | "task-flow"
  | "channel-management"
  | "flow-data-management"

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

export default function TelesaleSidebar({ activeTab, onTabChange }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentTab = activeTab || (searchParams.get("tab") as TabKey) || "task-flow"

  const menuItems: MenuItem[] = [
    {
      id: "task-flow",
      title: "Luồng phân phối",
      description: "Gán page vào nhóm, thành viên",
      icon: <TiFlowSwitch className="w-4.5 h-4.5" />,
    },
    {
      id: "task-activity",
      title: "Quy trình xử lý",
      description: "Quản lý quy trình và trạng thái",
      icon: <BsDiagram3 className="w-4.5 h-4.5" />,
    },
    {
      id: "task-status",
      title: "Trạng thái tác nghiệp",
      description: "Quản lý trạng thái công việc",
      icon: <IoSettingsOutline className="w-4.5 h-4.5" />,
    },
    {
      id: "task-action",
      title: "Hành động tác nghiệp",
      description: "Quản lý hành động xử lý công việc",
      icon: <BsLightningCharge className="w-4.5 h-4.5" />,
    },
    {
      id: "channel-management",
      title: "Quản lý trang Facebook",
      description: "Quản lý trang Facebook của nhân viên",
      icon: <SlSocialFacebook className="w-4.5 h-4.5" />,
    },
    {
      id: "flow-data-management",
      title: "Quản lý nguồn dữ liệu",
      description: "Quản lý các nguồn dữ liệu (Hotline, Ladi Page)",
      icon: <LuDatabase className="w-4.5 h-4.5" />,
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
          Quy trình tác nghiệp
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
