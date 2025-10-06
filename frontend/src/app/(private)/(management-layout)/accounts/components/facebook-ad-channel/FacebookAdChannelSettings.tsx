"use client"

import { AdChannel } from "@/features/channel/types"
import {
  ChannelWebhookStatusEnum,
  ChannelWebhookStatusLabel,
} from "@/features/channel/types/enums/channel-webhook-status.enum"
import clsx from "clsx"
import { BellRing, FolderGit2 } from "lucide-react"
import { useState } from "react"
import StatusBadge from "@/components/common/StatusBadge"
import Modal from "@/components/common/modal/Modal"
import FacebookAdChannelWorkflowTab from "./FacebookAdChannelWorkflowTab"
import FacebookAdChannelWebhookTab from "./FacebookAdChannelWebhookTab"
import Button from "@/components/common/button/Button"

type FacebookAdChannelSettingsProps = {
  adChannel?: AdChannel
  accessToken?: string
  isOpen: boolean
  onClose: () => void
}

export default function FacebookAdChannelSettings({
  adChannel,
  accessToken,
  isOpen,
  onClose,
}: FacebookAdChannelSettingsProps) {
  const [activeTab, setActiveTab] = useState<"workflows" | "webhook">("workflows")

  // Webhook status helper
  const getWebhookStatusConfig = () => {
    const status = adChannel?.webhookStatus
    switch (status) {
      case ChannelWebhookStatusEnum.ACTIVE:
        return {
          label: ChannelWebhookStatusLabel[ChannelWebhookStatusEnum.ACTIVE],
          variant: "active" as const,
        }
      case ChannelWebhookStatusEnum.INACTIVE:
        return {
          label: ChannelWebhookStatusLabel[ChannelWebhookStatusEnum.INACTIVE],
          variant: "inactive" as const,
        }
      case ChannelWebhookStatusEnum.ERROR:
        return {
          label: ChannelWebhookStatusLabel[ChannelWebhookStatusEnum.ERROR],
          variant: "failed" as const,
        }
      default:
        return {
          label: ChannelWebhookStatusLabel[ChannelWebhookStatusEnum.UNKNOWN],
          variant: "inactive" as const,
        }
    }
  }

  const webhookStatusConfig = getWebhookStatusConfig()

  return (
    <Modal
      title="Cài đặt tài khoản"
      isOpen={isOpen}
      onClose={onClose}
    >
      <div className="w-[65vw] h-[75vh] bg-white rounded-md">
        {/* Tabs */}
        <div className="border-b border-line">
          <nav className="flex space-x-8 px-4">
            <button
              type="button"
              onClick={() => setActiveTab("workflows")}
              className={clsx(
                "pt-4 pb-2 px-1 border-b-2 font-semibold text-[0.8rem] transition-colors flex items-center gap-2",
                activeTab === "workflows"
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-gray-300",
              )}
            >
              <FolderGit2 className="h-4 w-4" />
              Workflows
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("webhook")}
              className={clsx(
                "pt-4 pb-2 px-1 border-b-2 font-semibold text-[0.8rem] transition-colors flex items-center gap-2",
                activeTab === "webhook"
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-gray-300",
              )}
            >
              <BellRing className="h-4 w-4" />
              Webhook
              <StatusBadge variant={webhookStatusConfig.variant} label={webhookStatusConfig.label} />
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="min-h-[50vh] max-h-[50vh] overflow-auto custom-scrollbar">
          {!adChannel ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <p className="text-slate-500 text-lg">Không có dữ liệu Ad Channel</p>
                <p className="text-slate-400 text-sm mt-2">Vui lòng chọn một Ad Channel để xem cài đặt</p>
              </div>
            </div>
          ) : (
            <>
              {activeTab === "workflows" && <FacebookAdChannelWorkflowTab adChannel={adChannel} />}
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
      <div className="p-4 border-t border-line flex justify-end">
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </Modal>
  )
}
