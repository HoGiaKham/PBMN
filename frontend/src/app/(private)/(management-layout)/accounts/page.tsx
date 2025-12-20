"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { LuHistory as History, LuWallet as Wallet } from "react-icons/lu"
import { useEffect } from "react"
import FacebookAccountContainer from "./components/facebook-account/FacebookAccountContainer"

export default function AccountPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý tài khoản",
      subTitle: "Quản lý thông tin và hoạt động của tài khoản",
      icon: <Wallet className="text-primary" />,
      actions: [
        {
          label: "Xem lịch sử hoạt động",
          variant: "secondary",
          onClick: () => {
            alert("Chưa hỗ trợ tính năng này")
          },
          icon: <History size={18} />,
        },
      ],
    })
  }, [setHeaderSectionPage])

  return (
    <main>
      <div className="p-content">
        <FacebookAccountContainer />
      </div>
    </main>
  )
}
