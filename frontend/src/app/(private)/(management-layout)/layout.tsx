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
          "border-b border-b-line fixed z-[50] left-0 right-0 transition-all duration-300 ease-in-out",
          sidebarCollapsed
            ? "lg:left-[var(--sidebar-width-collapsed)]"
            : "lg:left-[var(--sidebar-width)]",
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
