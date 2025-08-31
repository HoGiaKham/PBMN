"use client"

import AppHeader from "@/components/layout/AppHeader"
import AppSidebar from "@/components/layout/AppSidebar"
import { loadRuntimeConfig } from "@/lib/server"
import { useEffect, useState } from "react"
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

  if (!ready) return (
    <div data-gated="true" />
  )

  return (
    <Providers>
      <div className="flex min-h-screen w-full max-w-full">
        {/* Sidebar */}
        <AppSidebar />

        {/* Header */}
        <AppHeader />

        {/* Content */}
        <main className="flex-1 w-full max-w-full pt-[var(--header-height)] pl-[var(--sidebar-width)] bg-white">
          {children}
        </main>
      </div>
    </Providers>
  )
}
