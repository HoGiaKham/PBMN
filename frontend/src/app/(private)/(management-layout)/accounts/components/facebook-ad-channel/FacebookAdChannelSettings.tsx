"use client"

import { AdChannel } from "@/features/channel/types"
import clsx from "clsx"
import {
  LuWebhook as Webhook,
  LuFolderGit2 as FolderGit2,
} from "react-icons/lu"
import { useState, useMemo } from "react"
import Modal from "@/components/common/modal/Modal"
import FacebookAdChannelWorkflowTab from "./FacebookAdChannelWorkflowTab"
import FacebookAdChannelWebhookTab from "./FacebookAdChannelWebhookTab"
import { getFacebookPictureUrl, getFacebookPictureUrlWithToken } from "@/lib/server/getFacebookPublic"
import Image from "next/image"

type TabType = "workflows" | "webhook"

interface TabConfig {
  id: TabType
  label: string
  icon: React.ReactNode
}

type FacebookAdChannelSettingsProps = {
  adChannel?: AdChannel
  accessToken?: string
  isOpen: boolean
  onClose: () => void
}

const TABS: TabConfig[] = [
  { id: "workflows", label: "Workflows", icon: <FolderGit2 className="h-4 w-4" /> },
  { id: "webhook", label: "Webhook", icon: <Webhook className="h-4 w-4" /> },
]

export default function FacebookAdChannelSettings({
  adChannel,
  accessToken,
  isOpen,
  onClose,
}: FacebookAdChannelSettingsProps) {
  const [activeTab, setActiveTab] = useState<TabType>("workflows")

  // Avatar URL for ad account
  const avatarUrl = useMemo(() => {
    if (!adChannel?.adProviderId) return ""
    const idForAvatar = adChannel.adProviderId
    return accessToken
      ? getFacebookPictureUrlWithToken(idForAvatar, accessToken)
      : getFacebookPictureUrl(idForAvatar)
  }, [adChannel?.adProviderId, accessToken])

  return (
    <Modal title="Cài đặt tài khoản" isOpen={isOpen} onClose={onClose}>
      <div className="w-[55vw] h-[75vh] overflow-hidden flex flex-col">
        {/* Ad Account Header */}
        {adChannel?.adProviderId && (
          <div className="flex items-start gap-4 p-4 border-b border-line bg-gray-50">
            {avatarUrl && (
              <Image
                src={avatarUrl}
                alt={adChannel.adProviderName || `Ad Account ${adChannel.adProviderId}`}
                width={50}
                height={50}
                className="rounded-full min-w-[50px] min-h-[50px] max-w-[50px] max-h-[50px]"
              />
            )}
            <div className="flex flex-col flex-1">
              <h3 className="font-semibold text-[0.9rem] tracking-tight text-slate-700">
                {adChannel.adProviderName || "Unknown Ad Account"}
              </h3>
              <p className="mt-1 text-[0.775rem] tracking-tight text-slate-500">
                ID: {adChannel.adProviderId}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-line bg-white pt-3 px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "relative flex items-center gap-2 px-3.5 pt-2 pb-1.5 !outline-none rounded-t-df border-x border-t -mb-px transition duration-150",
                activeTab === tab.id
                  ? "text-slate-700 border-line bg-white"
                  : "text-slate-500 border-transparent hover:text-slate-900",
              )}
              aria-current={activeTab === tab.id ? "page" : undefined}
            >
              {tab.icon}
              <span className="align-middle tracking-[-0.025px] font-semibold text-[0.8rem]">
                {tab.label}
              </span>
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {!adChannel ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-slate-500 text-lg">Không có dữ liệu Ad Channel</p>
                <p className="text-slate-400 text-sm mt-2">
                  Vui lòng chọn một Ad Channel để xem cài đặt
                </p>
              </div>
            </div>
          ) : (
            <>
              {activeTab === "workflows" && (
                <FacebookAdChannelWorkflowTab adChannel={adChannel} />
              )}
              {activeTab === "webhook" && (
                <FacebookAdChannelWebhookTab
                  adChannel={adChannel}
                  accessToken={accessToken}
                  onClose={onClose}
                />
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
