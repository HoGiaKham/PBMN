'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import RouteLoading from '@/components/common/RouteLoading'

async function loadRuntimeConfig() {
  const res = await fetch('/api/env', { cache: 'no-store' })
  if (!res.ok) throw new Error('Failed to load /api/env')
  const cfg = await res.json()
    ; (window as any).__RUNTIME_CONFIG__ = cfg // đặt global cho client code dùng
  return cfg
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const queryClient = useMemo(() => new QueryClient(), [])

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

  if (!ready) return null

  return (
    <QueryClientProvider client={queryClient}>
      <RouteLoading />
      {children}
    </QueryClientProvider>
  )
}
