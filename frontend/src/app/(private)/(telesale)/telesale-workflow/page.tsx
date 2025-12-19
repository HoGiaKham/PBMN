"use client"

import HeaderSectionPage from "@/components/common/HeaderSectionPage"
import {
  ManagementLayoutProvider,
  useManagementLayoutState,
} from "@/context/ManagementLayoutContext"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"
import { useSearchParams } from "next/navigation"
import { useEffect } from "react"
import { BiHistory } from "react-icons/bi"
import AssignmentFlowTab from "./components/assignment-flow/AssignmentFlowTab"
import LadiPageManagementTab from "./components/ladi-page-management/LadiPageManagementTab"
import TelesaleSidebar from "./components/shared/TelesaleSidebar"
import TaskActionTab from "./components/task-action/TaskActionTab"
import TaskActivityTab from "./components/task-activity/TaskActivityTab"
import ChannelManagementTab from "./components/channel-management/ChannelManagementTab"
import TaskStatusTab from "./components/task-status/TaskStatusTab"

type TabKey = "task-activity" | "task-status" | "task-action" | "task-flow" | "channel-management" | "ladi-page-management"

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
  const tab = (searchParams.get("tab") as TabKey) || "task-flow"

  useEffect(() => {
    setHeaderSectionPage({
      title: "Telesale",
      subTitle: "Quản lý quy trình và trạng thái telesale",
      icon: <BiHistory size={24} className="text-primary" />,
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
      <div className="mt-[var(--header-section-height)]">
        <div className="w-full flex h-screen-minus-header-section">
          {/* Fixed Sidebar */}
          <div className="w-[350px] h-screen-minus-header-section relative shrink-0">
            <div className="absolute top-0 left-0 w-full h-full">
              <TelesaleSidebar />
            </div>
          </div>

          {/* Scrollable Main Content */}
          <div className="h-screen-minus-header-section flex-1 overflow-y-auto custom-scrollbar bg-slate-50">
            {tab === "task-flow" && <AssignmentFlowTab key="task-flow" />}
            {tab === "task-activity" && <TaskActivityTab key="task-activity" />}
            {tab === "task-status" && <TaskStatusTab key="task-status" />}
            {tab === "task-action" && <TaskActionTab key="task-action" />}
            {tab === "channel-management" && <ChannelManagementTab key="channel-management" />}
            {tab === "ladi-page-management" && <LadiPageManagementTab key="ladi-page-management" />}
          </div>
        </div>
      </div>
    </>
  )
}
