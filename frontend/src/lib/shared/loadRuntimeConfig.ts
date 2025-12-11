"use client"

export async function loadRuntimeConfig() {
  const res = await fetch("/api/env", { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load /api/env")
  const cfg = await res.json()
  ;(window as any).__RUNTIME_CONFIG__ = cfg
  return cfg
}

