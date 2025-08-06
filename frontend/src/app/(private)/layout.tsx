'use client'

import AppHeader from '@/components/layout/AppHeader'
import AppSidebar from '@/components/layout/AppSidebar'
import AuthInitProvider from '../AuthInitProvider'

export default function PrivateLayout({ children }: { children: React.ReactNode }) {

  return (
    <AuthInitProvider>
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
    </AuthInitProvider>
  )
}
