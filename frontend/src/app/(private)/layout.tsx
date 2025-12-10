"use client"

import AppHeader from "@/components/layout/AppHeader"
import AppSidebar from "@/components/layout/AppSidebar"
import { loadRuntimeConfig } from "@/lib/shared/loadRuntimeConfig"
import { useEffect, useState } from "react"
import Providers from "./providers"
import { useTheme } from "@/context/ThemeContext"
import clsx from "clsx"

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadRuntimeConfig()
      .catch((err) => {
        console.error(err)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true 
    }
  }, [])

  if (!ready) return <div data-gated="true" />

  return (
    <Providers>
      <PrivateLayoutInner>{children}</PrivateLayoutInner>
    </Providers>
  )
}

function PrivateLayoutInner({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed } = useTheme()

  return (
    <div className="flex min-h-screen w-full max-w-full">
      {/* Sidebar */}
      <AppSidebar />

      {/* Header */}
      <AppHeader />

      {/* Content */}
      <main
        className={clsx(
          "flex-1 w-full max-w-full pt-[var(--header-height)] bg-white transition-all duration-300",
          sidebarCollapsed ? "pl-[var(--sidebar-width-collapsed)]" : "pl-[var(--sidebar-width)]",
        )}
      >
        {children}
      </main>
    </div>
  )
}
