"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { Folder } from "lucide-react"
import { useEffect } from "react"
import FacebookPageMenu from "./components/FacebookPageMenu"

export default function ChannelPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý trang Facebook",
      subTitle: "Theo dõi và quản lý các trang Facebook của bạn",
      icon: <Folder className="text-primary" />,
      actions: [],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="p-content">
      <div>
        <FacebookPageMenu />
      </div>
    </div>
  )
}
