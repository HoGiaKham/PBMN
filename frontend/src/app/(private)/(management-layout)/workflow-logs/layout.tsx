"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { History } from "lucide-react"
import { useEffect } from "react"
import Navigation from "./components/Navigation"

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  const { setHeaderSectionPage } = useManagementLayoutState()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Nhật ký tự động hóa",
      subTitle: "Track and review process activities",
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
