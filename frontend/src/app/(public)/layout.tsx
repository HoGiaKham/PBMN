'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AuthLoadingOverlay from '@/components/overlay/AuthLoadingOverlay'
import Image from 'next/image'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')

    if (token) {
      router.replace('/home')
    } else {
      setCheckingAuth(false)
    }
  }, [router])

  if (checkingAuth) {
    return <AuthLoadingOverlay />
  }

  return (
    <div>
      {children}
    </div>
  )
}
