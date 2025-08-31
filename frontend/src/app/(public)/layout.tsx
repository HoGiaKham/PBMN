"use client"

import { loadRuntimeConfig } from "@/lib/server"
import { useEffect, useState } from "react"

export default function PublicLayout({ children }: { children: React.ReactNode }) {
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
    <>
      {children}
    </>
  )
}
