"use client"

import { ChannelProviderEnum } from "@/features/channel/types"
import clsx from "clsx"
import Image from "next/image"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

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
    <div className="border-b border-line px-content pt-content pb-2">
      <div className="flex gap-2">
        <button
          className={clsx(
            "pl-2.5 pr-3.5 py-2 text-[0.85rem] flex items-center gap-2.5 rounded-df transition font-semibold",
            activeTab === ChannelProviderEnum.FACEBOOK
              ? "bg-primary-bg text-primary"
              : "text-gray-700 hover:bg-slate-50 hover:text-primary",
          )}
          onClick={() => handleTabClick(ChannelProviderEnum.FACEBOOK)}
        >
          <Image src="/images/facebook.png" alt="Facebook" width={18} height={18} />
          Tài khoản Facebook
        </button>

        <button
          className={clsx(
            "pl-2.5 pr-3.5 py-2 text-[0.85rem] flex items-center gap-2.5 rounded-df transition font-semibold",
            activeTab === ChannelProviderEnum.GOOGLE
              ? "bg-primary-bg text-primary"
              : "text-gray-700 hover:bg-slate-50 hover:text-primary",
          )}
          onClick={() => handleTabClick(ChannelProviderEnum.GOOGLE)}
        >
          <Image src="/images/google.png" alt="Google" width={18} height={18} />
          Tài khoản Google
        </button>
      </div>
    </div>
  )
}
