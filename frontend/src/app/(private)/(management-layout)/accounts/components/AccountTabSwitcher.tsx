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
    <div className="flex gap-4 border-b border-line pt-content px-content">
      <button
        className={clsx(
          "pl-4 pr-6 py-2 text-base flex items-center gap-3.5 border-b-2 transition font-semibold",
          activeTab === ChannelProviderEnum.FACEBOOK
            ? "border-primary text-primary font-bold"
            : "border-transparent text-gray-500 hover:text-primary",
        )}
        onClick={() => handleTabClick(ChannelProviderEnum.FACEBOOK)}
      >
        <Image src="/images/facebook.png" alt="Facebook" width={20} height={20} />
        Facebook
      </button>

      <button
        className={clsx(
          "pl-4 pr-6 py-2 text-base flex items-center gap-3.5 border-b-2 transition font-semibold",
          activeTab === ChannelProviderEnum.GOOGLE
            ? "border-primary text-primary font-bold"
            : "border-transparent text-gray-500 hover:text-primary",
        )}
        onClick={() => handleTabClick(ChannelProviderEnum.GOOGLE)}
      >
        <Image src="/images/google.png" alt="Google" width={20} height={20} />
        Google
      </button>
    </div>
  )
}
