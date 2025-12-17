"use client"

import { ChannelProviderEnum } from "@/lib/shared/enums"
import clsx from "clsx"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { LuLink as LinkIcon } from "react-icons/lu"

export function AccountTabSwitcher({
  onTabChange,
}: {
  onTabChange: (tab: ChannelProviderEnum) => void
}) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Đọc tab từ URL query
  const tabFromUrl = searchParams.get("tab") as ChannelProviderEnum | null
  const [activeTab, setActiveTab] = useState<ChannelProviderEnum>(
    tabFromUrl || ChannelProviderEnum.FACEBOOK,
  )

  // Update state khi URL thay đổi (nếu người dùng nhập URL thủ công)
  useEffect(() => {
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl)
      onTabChange(tabFromUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabFromUrl])

  const handleTabClick = (tab: ChannelProviderEnum) => {
    setActiveTab(tab)
    onTabChange(tab)

    const newSearchParams = new URLSearchParams(searchParams.toString())
    newSearchParams.set("tab", tab)

    // Thay đổi URL mà không reload trang
    router.replace(`?${newSearchParams.toString()}`)
  }

  return (
    <div className="border-b border-line px-content py-content">
      <div className="flex gap-2">
        <button
          className={clsx(
            "pl-2.5 pr-4 py-2 text-[0.85rem] flex items-center gap-2.5 rounded-df transition font-semibold",
            activeTab === ChannelProviderEnum.FACEBOOK
              ? "bg-primary-bg text-primary"
              : "text-gray-700 hover:bg-slate-50 hover:text-primary",
          )}
          onClick={() => handleTabClick(ChannelProviderEnum.FACEBOOK)}
        >
          <Image src="/images/facebook.png" alt="Facebook" width={22} height={22} />
          Tài khoản Facebook
        </button>

        <button
          className={clsx(
            "pl-2.5 pr-4 py-2 text-[0.85rem] flex items-center gap-2.5 rounded-df transition font-semibold",
            activeTab === ChannelProviderEnum.LADI_PAGE
              ? "bg-primary-bg text-primary"
              : "text-gray-700 hover:bg-slate-50 hover:text-primary",
          )}
          onClick={() => handleTabClick(ChannelProviderEnum.LADI_PAGE)}
        >
          <LinkIcon size={22} />
          Quản lý Ladi Page
        </button>
      </div>
    </div>
  )
}
