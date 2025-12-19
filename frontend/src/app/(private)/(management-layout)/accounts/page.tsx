"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { ChannelProviderEnum } from "@/lib/shared/enums"
import { LuHistory as History, LuWallet as Wallet, LuLink as LinkIcon } from "react-icons/lu"
import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { AccountTabSwitcher } from "./components/AccountTabSwitcher"
import FacebookAccountContainer from "./components/facebook-account/FacebookAccountContainer"
import LadiPageContainer from "./components/ladi-page/LadiPageContainer"

export default function AccountPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const searchParams = useSearchParams()
  
  // Đọc tab từ URL khi khởi tạo
  const tabFromUrl = searchParams.get("tab") as ChannelProviderEnum | null
  const [currentTab, setCurrentTab] = useState<ChannelProviderEnum>(
    tabFromUrl || ChannelProviderEnum.FACEBOOK
  )
  
  // Sync với URL khi URL thay đổi (khi refresh page)
  useEffect(() => {
    if (tabFromUrl && tabFromUrl !== currentTab) {
      setCurrentTab(tabFromUrl)
    }
  }, [tabFromUrl, currentTab])

  useEffect(() => {
    const title = currentTab === ChannelProviderEnum.LADI_PAGE 
      ? "Quản lý Ladi Page" 
      : "Quản lý tài khoản"
    
    const subTitle = currentTab === ChannelProviderEnum.LADI_PAGE
      ? "Quản lý các trang Ladi Page của bạn"
      : "Quản lý thông tin và hoạt động của tài khoản"

    const icon = currentTab === ChannelProviderEnum.LADI_PAGE
      ? <LinkIcon className="text-primary" />
      : <Wallet className="text-primary" />

    setHeaderSectionPage({
      title,
      subTitle,
      icon,
      actions: currentTab === ChannelProviderEnum.FACEBOOK ? [
        {
          label: "Xem lịch sử hoạt động",
          variant: "secondary",
          onClick: () => {
            alert("Chưa hỗ trợ tính năng này")
          },
          icon: <History size={18} />,
        },
      ] : [],
    })
  }, [setHeaderSectionPage, currentTab])

  return (
    <main>
      <AccountTabSwitcher onTabChange={setCurrentTab} />
      <div className="p-content">
        {currentTab === ChannelProviderEnum.FACEBOOK && <FacebookAccountContainer />}
        {currentTab === ChannelProviderEnum.LADI_PAGE && <LadiPageContainer />}
      </div>
    </main>
  )
}
