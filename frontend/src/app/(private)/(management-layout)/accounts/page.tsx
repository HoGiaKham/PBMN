"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { ChannelProviderEnum } from "@/features/channel/types"
import { LuHistory as History, LuWallet as Wallet } from "react-icons/lu"
import { useEffect, useState } from "react"
import { AccountTabSwitcher } from "./components/AccountTabSwitcher"
import FacebookAccountContainer from "./components/facebook-account/FacebookAccountContainer"

export default function AccountPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [currentTab, setCurrentTab] = useState<ChannelProviderEnum>(ChannelProviderEnum.FACEBOOK)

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
      <AccountTabSwitcher onTabChange={setCurrentTab} />
      <div className="p-content">
        {currentTab === ChannelProviderEnum.FACEBOOK && <FacebookAccountContainer />}

        {currentTab === ChannelProviderEnum.GOOGLE && (
          <div className="text-gray-500 italic font-medium text-center">
            Tính năng Google đang phát triển...
          </div>
        )}
      </div>
    </main>
  )
}
