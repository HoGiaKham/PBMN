"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { History } from "lucide-react"
import { useEffect } from "react"
import Navigation from "./components/Navigation"

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  const { setHeaderSectionPage } = useManagementLayoutState()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Workflow History",
      subTitle: "Lịch sử hoạt động Workflow",
      icon: <History className="text-primary" />,
    })
  }, [setHeaderSectionPage])

  return (
    <div className="w-full">
      <Navigation />
      {children}
    </div>
  )
}
