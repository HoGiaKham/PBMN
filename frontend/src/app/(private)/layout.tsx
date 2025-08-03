'use client'

import AppHeader from '@/components/layout/AppHeader'
import AppSidebar from '@/components/layout/AppSidebar'
import AuthLoadingOverlay from '@/components/overlay/AuthLoadingOverlay'
import { SessionProvider } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (!token) {
      router.replace('/login')
    } else {
      setCheckingAuth(false)
    }
  }, [router])

  if (checkingAuth) {
    return <AuthLoadingOverlay />
  }

  return (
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
  )
}
