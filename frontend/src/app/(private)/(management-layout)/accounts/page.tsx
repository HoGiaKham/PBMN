"use client"

import PageHeader from "@/components/common/PageHeader"
import { LuHistory as History, LuWallet as Wallet } from "react-icons/lu"
import FacebookAccountContainer from "./components/facebook-account/FacebookAccountContainer"

export default function AccountPage() {

  return (
    <main>
      <PageHeader
      title= "Quản lý tài khoản"
      subTitle= "Quản lý thông tin và hoạt động của tài khoản"
      icon= {<Wallet className="text-primary" />}
      actions= {[
        {
          label: "Xem lịch sử hoạt động",
          variant: "secondary",
          onClick: () => {
            alert("Chưa hỗ trợ tính năng này")
          },
          icon: <History size={18} />,
        },
      ]}
      />
      <div className="p-content">
        <FacebookAccountContainer />
      </div>
    </main>
  )
}
