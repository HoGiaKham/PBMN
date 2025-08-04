'use client'

import AppHeader from '@/components/layout/AppHeader'
import AppSidebar from '@/components/layout/AppSidebar'
import { SessionProvider } from 'next-auth/react'

export default function PrivateLayout({ children }: { children: React.ReactNode }) {

  return (
    <SessionProvider>
      <div className="flex min-h-screen w-full max-w-full">
        {/* Sidebar */}
        <AppSidebar />

        {/* Header */}
        <AppHeader />

        {/* Content */}
        <main className="flex-1 w-full max-w-full pt-[var(--header-height)] pl-[var(--sidebar-width)] bg-white pb-[120px]">
          {children}
        </main>
      </div>
    </SessionProvider>
  )
}
