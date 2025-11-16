"use client"

import HeaderSectionPage from "@/components/common/HeaderSectionPage"
import MessageToast from "@/components/common/MessageToast"
import TelesaleSidebar from "@/components/common/TelesaleSidebar"
import {
  ManagementLayoutProvider,
  useManagementLayoutState,
} from "@/context/ManagementLayoutContext"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"
import { useSearchParams } from "next/navigation"
import { useEffect } from "react"
import { BiHistory } from "react-icons/bi"
import TaskStatusTab from "./components/TaskStatusTab"
import WorkflowTab from "./components/WorkflowTab"

type TabKey = "workflow" | "task-status"

export default function TelesaleWorkflowPage() {
  return (
    <ManagementLayoutProvider>
      <Layout />
    </ManagementLayoutProvider>
  )
}

function Layout() {
  const { sidebarCollapsed } = useTheme()
  const { headerSectionPage, setHeaderSectionPage } = useManagementLayoutState()
  const searchParams = useSearchParams()
  const tab = (searchParams.get("tab") as TabKey) || "workflow"

  useEffect(() => {
    setHeaderSectionPage({
      title: "Telesale",
      subTitle: "Quản lý quy trình và trạng thái telesale",
      icon: <BiHistory className="text-primary" />,
    })
  }, [setHeaderSectionPage])

  return (
    <>
      <div
        className={clsx(
          "border-b border-b-line fixed z-[50] left-[var(--sidebar-width)] right-0",
          sidebarCollapsed && "left-[var(--sidebar-width-collapsed)]",
        )}
      >
        <HeaderSectionPage {...headerSectionPage} />
      </div>
      <div className="lg:pt-[70px] pt-[70px] w-full flex h-screen-minus-header-section">
        {/* Fixed Sidebar */}
        <div className="w-[350px] h-screen-minus-header-section relative flex-shrink-0">
          <div className="absolute top-0 left-0 w-full h-full">
            <TelesaleSidebar />
          </div>
        </div>

        {/* Scrollable Main Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50">
          <MessageToast />
          {tab === "workflow" && <WorkflowTab />}
          {tab === "task-status" && <TaskStatusTab />}
        </div>
      </div>
    </>
  )
}
