"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { History } from "lucide-react"
import { useEffect } from "react"
import Navigation from "./components/Navigation"

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  const { setHeaderSectionPage } = useManagementLayoutState()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Lịch sử xử lý",
      subTitle: "Theo dõi các hoạt động tự động và kết quả thực thi",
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
