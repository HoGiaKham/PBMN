"use client"

import HeaderSectionPage from "@/components/common/HeaderSectionPage"
import MessageToast from "@/components/common/MessageToast"
import {
  ManagementLayoutProvider,
  useManagementLayoutState,
} from "@/context/ManagementLayoutContext"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  return (
    <ManagementLayoutProvider>
      <Layout>{children}</Layout>
    </ManagementLayoutProvider>
  )
}

function Layout({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed } = useTheme()
  const { headerSectionPage } = useManagementLayoutState()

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
      <div className="lg:pt-[70px] pt-[70px] w-full">
        <MessageToast />
        {children}
      </div>
    </>
  )
}
