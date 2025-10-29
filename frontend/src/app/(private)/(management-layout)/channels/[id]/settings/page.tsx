"use client"

import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { getChannelById } from "@/features/channel/services/channel-service"
import { Channel } from "@/features/channel/types"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { useRouter, useSearchParams } from "next/navigation"
import { use, useEffect, useState } from "react"
import { LuFolder } from "react-icons/lu"
import ChannelSettingsSidebar from "./components/ChannelSettingsSidebar"
import QuickReplyTab from "./components/quick-reply-template/QuickReplyTemplateTab"
import TagsTab from "./components/conversation-tag/TagsTab"
import SyncTab from "./components/sync/SyncTab"

type TabType = "templates" | "tags" | "sync"

export default function ChannelSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const searchParams = useSearchParams()
  const tab = (searchParams.get("tab") as TabType) || "templates"

  const [channel, setChannel] = useState<Channel | null>(null)
  const [loading, setLoading] = useState(true)
  const { setHeaderSectionPage } = useManagementLayoutState()
  
  // Fetch all channels once at page level
  const { data: allChannels = [] } = useChannelsQuery({ isActive: true })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý trang Facebook",
      subTitle: "Theo dõi và quản lý các trang Facebook của bạn",
      icon: <LuFolder className="text-primary" />,
      actions: [],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const fetchChannel = async () => {
      try {
        setLoading(true)
        const data = await getChannelById(Number(id))
        setChannel(data)
      } catch (error) {
        console.error("Failed to fetch channel:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchChannel()
  }, [id])

  const handleTabChange = (newTab: TabType) => {
    router.push(`/channels/${id}/settings?tab=${newTab}`)
  }

  const handleChannelChange = (channelId: number) => {
    router.push(`/channels/${channelId}/settings?tab=${tab}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="inline-block w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin mb-3"></div>
          <p className="text-sm text-slate-500">Đang tải...</p>
        </div>
      </div>
    )
  }

  if (!channel) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <p className="text-lg font-medium text-slate-700 mb-2">Không tìm thấy trang</p>
          <button
            onClick={() => router.push("/channels")}
            className="text-primary hover:underline text-sm"
          >
            Quay lại danh sách trang
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen-minus-header-section">
      {/* Fixed Sidebar */}
      <div className="w-[350px] h-screen-minus-header-section relative">
        <div className="absolute top-0 left-0 w-full h-full">
          <ChannelSettingsSidebar
            channel={channel}
            channels={allChannels}
            activeTab={tab}
            onTabChange={handleTabChange}
            onChannelChange={handleChannelChange}
          />
        </div>
      </div>

      {/* Scrollable Main Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-slate-50">
        {tab === "templates" && <QuickReplyTab channel={channel} />}
        {tab === "tags" && <TagsTab channel={channel} />}
        {tab === "sync" && <SyncTab channel={channel} allChannels={allChannels} />}
      </div>
    </div>
  )
}
