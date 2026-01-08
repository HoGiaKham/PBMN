"use client"

import {
  ManagementLayoutProvider,
  useManagementLayoutState,
} from "@/context/ManagementLayoutContext"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"
import { useSearchParams } from "next/navigation"
import { useEffect } from "react"
import { LuDatabase } from "react-icons/lu"
import TelesalesFlowDataTab from "./components/telesales-flow-data/TelesalesFlowDataTab"
import LadiPageTab from "./components/ladi-page/LadiPageTab"
import DataSourceSidebar from "./components/shared/DataSourceSidebar"
import FacebookPageTab from "./components/facebook-pages/FacebookPageTab"
type TabKey = "telesales-flow-data" | "ladi-page" | "facebook-page"

export default function DataSourcePage() {
  return (
    <Layout />
  )
}

function Layout() {
  const { sidebarCollapsed } = useTheme()
  const { setHeaderSectionPage } = useManagementLayoutState()
  const searchParams = useSearchParams()
  const tab = (searchParams.get("tab") as TabKey) || "telesales-flow-data"

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý nguồn dữ liệu",
      subTitle: "Quản lý các nguồn dữ liệu của bạn",
      icon: <LuDatabase size={24} className="text-primary" />,
    })
  }, [setHeaderSectionPage])

  return (
    <div className="w-full flex h-screen-minus-header-section">
      {/* Fixed Sidebar */}
      <div className="w-[350px] h-screen-minus-header-section relative shrink-0">
        <div className="absolute top-0 left-0 w-full h-full">
          <DataSourceSidebar />
        </div>
      </div>

      {/* Scrollable Main Content */}
      <div className="h-screen-minus-header-section flex-1 overflow-y-auto custom-scrollbar bg-slate-50">
        {tab === "telesales-flow-data" && <TelesalesFlowDataTab key="telesales-flow-data" />}
        {tab === "ladi-page" && <LadiPageTab key="ladi-page" />}
        {tab === "facebook-page" && <FacebookPageTab key="facebook-page"/>}
      </div>
    </div>
  )
}

