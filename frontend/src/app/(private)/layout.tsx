"use client"

import AppHeader from "@/components/layout/AppHeader"
import AppSidebar from "@/components/layout/AppSidebar"
import { useTheme } from "@/context/ThemeContext"
import { loadRuntimeConfig } from "@/lib/shared/loadRuntimeConfig"
import { getRouteTitle } from "@/lib/shared/route-title.config"
import clsx from "clsx"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Toaster } from "sonner"
import Providers from "./providers"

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
  const pathname = usePathname()

  // Update document title based on current route
  useEffect(() => {
    const baseTitle = "SocialFlow - Phân Bón Miền Nam"
    const pageTitle = getRouteTitle(pathname)
    
    document.title = pageTitle ? `${pageTitle} - ${baseTitle}` : baseTitle
  }, [pathname])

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
          "pl-0 lg:pl-[var(--sidebar-width)]",
          sidebarCollapsed && "lg:pl-[var(--sidebar-width-collapsed)]",
        )}
      >
        {children}
      </main>
      <Toaster position="top-right" visibleToasts={4} duration={10000} className="my-toaster" />
    </div>
  )
}
