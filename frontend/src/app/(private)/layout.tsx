'use client'

import MessageToast from '@/components/common/MessageToast'
import AppHeader from '@/components/layout/AppHeader'
import AppSidebar from '@/components/layout/AppSidebar'
import AuthLoadingOverlay from '@/components/overlay/AuthLoadingOverlay'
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
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <AppSidebar />

      {/* Header */}
      <AppHeader />

      {/* Content */}
      <main className="flex-1 mt-[72px] ml-[250px] bg-white">
        <div className="min-h-[200vh]">
          <MessageToast />
          {children}
        </div>
      </main>
    </div>
  )
}
