"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { ChannelProviderEnum } from "@/features/channel/types"
import { History, Wallet } from "lucide-react"
import { useEffect, useState } from "react"
import { AccountTabSwitcher } from "./components/AccountTabSwitcher"
import FacebookAccountModal from "./components/facebook-account/FacebookAccountModal"

export default function AccountPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [currentTab, setCurrentTab] = useState<ChannelProviderEnum>(ChannelProviderEnum.FACEBOOK)

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý tài khoản",
      subTitle: "Management your accounts",
      icon: <Wallet className="text-primary" />,
      actions: [
        {
          label: "Xem lịch sử hoạt động",
          variant: "secondary",
          onClick: () => {
            alert("Chưa hỗ trợ tính năng này")
          },
          icon: <History size={18} />,
          className: "pl-2 pr-4 flex gap-2 items-center border border-line",
        },
      ],
    })
  }, [setHeaderSectionPage])

  return (
    <main>
      <AccountTabSwitcher onTabChange={setCurrentTab} />
      <div className="p-content">
        {currentTab === ChannelProviderEnum.FACEBOOK && <FacebookAccountModal />}

        {currentTab === ChannelProviderEnum.GOOGLE && (
          <div className="text-gray-500 italic font-medium text-center">
            Tính năng Google đang phát triển...
          </div>
        )}
      </div>
    </main>
  )
}
