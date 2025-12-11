"use client"

import { type  HeaderSectionPageProps } from "@/components/common/HeaderSectionPage"
import { createContext, useContext, useState } from "react"

type ManagementLayoutState = {
  headerSectionPage: HeaderSectionPageProps
  setHeaderSectionPage: (props: HeaderSectionPageProps) => void
}

const ManagementLayoutContext = createContext<ManagementLayoutState | null>(null)

export const ManagementLayoutProvider = ({ children }: { children: React.ReactNode }) => {
  const [headerSectionPage, setHeaderSectionPage] = useState<HeaderSectionPageProps>({})

  return (
    <ManagementLayoutContext.Provider value={{ headerSectionPage, setHeaderSectionPage }}>
      {children}
    </ManagementLayoutContext.Provider>
  )
}

export const useManagementLayoutState = () => {
  const ctx = useContext(ManagementLayoutContext)
  if (!ctx) throw new Error("useManagementLayoutState must be used inside LayoutProvider")
  return ctx
}
