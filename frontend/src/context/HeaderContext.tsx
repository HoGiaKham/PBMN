"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

type HeaderContextValue = {
  headerContent: ReactNode | null
  setHeaderContent: (content: ReactNode | null) => void
}

const HeaderContext = createContext<HeaderContextValue | undefined>(undefined)

export function HeaderProvider({ children }: { children: React.ReactNode }) {
  const [headerContent, setHeaderContent] = useState<ReactNode | null>(null)

  const value: HeaderContextValue = {
    headerContent,
    setHeaderContent,
  }

  return <HeaderContext.Provider value={value}>{children}</HeaderContext.Provider>
}

export function useHeader() {
  const ctx = useContext(HeaderContext)
  if (!ctx) throw new Error("useHeader must be used within HeaderProvider")
  return ctx
}
