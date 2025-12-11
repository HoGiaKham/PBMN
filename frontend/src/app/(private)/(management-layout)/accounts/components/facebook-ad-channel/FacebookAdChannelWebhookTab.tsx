"use client"

import type { AdChannel } from "@/features/channel/types"
import { ChannelWebhookStatusEnum } from "@/lib/shared/enums"
import { CHANNEL_WEBHOOK_STATUS_LABELS } from "@/lib/shared/options"
import StatusBadge from "@/components/common/StatusBadge"
import Button from "@/components/common/button/Button"
import { showToast } from "@/components/common/ToastMessage"
import { LuCheckCheck as CheckCheck, LuLoader as Loader2, LuPlay as Play } from "react-icons/lu"
import { useCallback, useState } from "react"
import {
  subscribeAdAccountsWebhookWithDefaults,
  FACEBOOK_WEBHOOK_FIELDS,
} from "@/features/facebook/services/facebook-service"

type FacebookAdChannelWebhookTabProps = {
  adChannel?: AdChannel
  accessToken?: string
  onClose?: () => void
}

export default function FacebookAdChannelWebhookTab({
  adChannel,
  accessToken,
  onClose,
}: FacebookAdChannelWebhookTabProps) {
  const [webhookActionLoading, setWebhookActionLoading] = useState(false)

  // Webhook status helper
  const getWebhookStatusConfig = () => {
    const status = adChannel?.webhookStatus
    switch (status) {
      case ChannelWebhookStatusEnum.ACTIVE:
        return {
          label: CHANNEL_WEBHOOK_STATUS_LABELS[ChannelWebhookStatusEnum.ACTIVE],
          variant: "active" as const,
        }
      case ChannelWebhookStatusEnum.INACTIVE:
        return {
          label: CHANNEL_WEBHOOK_STATUS_LABELS[ChannelWebhookStatusEnum.INACTIVE],
          variant: "inactive" as const,
        }
      case ChannelWebhookStatusEnum.ERROR:
        return {
          label: CHANNEL_WEBHOOK_STATUS_LABELS[ChannelWebhookStatusEnum.ERROR],
          variant: "failed" as const,
        }
      default:
        return {
          label: CHANNEL_WEBHOOK_STATUS_LABELS[ChannelWebhookStatusEnum.UNKNOWN],
          variant: "inactive" as const,
        }
    }
  }

  const webhookStatusConfig = getWebhookStatusConfig()
  const isWebhookActive = adChannel?.webhookStatus === ChannelWebhookStatusEnum.ACTIVE

  // Webhook subscribe handler
  const handleWebhookSubscribe = useCallback(async () => {
    if (!accessToken) {
      showToast({
        status: "failed",
        title: "Thiếu access token",
        content: "Không thể đăng ký webhook do thiếu access token.",
      })
      return
    }

    try {
      setWebhookActionLoading(true)
      const result = await subscribeAdAccountsWebhookWithDefaults(
        [adChannel!.adProviderId],
        accessToken,
        [...FACEBOOK_WEBHOOK_FIELDS.AD_ACCOUNT_DEFAULT],
      )

      if (result.success) {
        showToast({
          status: "success",
          title: "Đăng ký webhook thành công",
          content: "Webhook đã được kích hoạt cho tài khoản quảng cáo.",
        })
        onClose?.() // Close modal and trigger parent refresh
      } else {
        showToast({
          status: "failed",
          title: "Đăng ký webhook thất bại",
          content: result.message || "Không thể đăng ký webhook.",
        })
      }
    } catch (error: any) {
      console.error("Lỗi khi đăng ký webhook:", error)
      showToast({
        status: "failed",
        title: "Lỗi đăng ký webhook",
        content: "Có lỗi xảy ra khi đăng ký webhook.",
      })
    } finally {
      setWebhookActionLoading(false)
    }
  }, [accessToken, adChannel, onClose])

  if (!adChannel) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-slate-500">Không có dữ liệu Ad Channel</p>
      </div>
    )
  }

  return (
    <div className="p-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        {/* Ad Channel Info */}
        <div className="border border-line rounded-df p-3">
          <h3 className="font-medium text-sm mb-2">Thông tin tài khoản quảng cáo</h3>
          <div className="space-y-1 text-sm text-slate-700">
            <p>
              <span className="font-medium">ID:</span> {adChannel.adProviderId}
            </p>
            <p>
              <span className="font-medium">Tên:</span> {adChannel.adProviderName}
            </p>
          </div>
        </div>

        {/* Webhook Status */}
        <div className="border border-line rounded-df p-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-sm">Trạng thái Webhook</h3>
          </div>

          {/* Action Button */}
          <div className="flex gap-2 items-center">
            <StatusBadge variant={webhookStatusConfig.variant} label={webhookStatusConfig.label} />
            {!isWebhookActive && (
              <Button
                type="button"
                size="sm"
                onClick={handleWebhookSubscribe}
                disabled={webhookActionLoading || !accessToken}
                className="flex items-center gap-1.5"
              >
                {webhookActionLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <Play size={15} />
                    Đăng ký Webhook
                  </>
                )}
              </Button>
            )}
            {isWebhookActive && (
              <div className="text-sm text-green-600 font-medium flex items-center gap-1.5">
                <CheckCheck size={16} />
                Webhook đã được đăng ký
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Webhook Fields Info */}
      <div className="border border-line rounded-df p-3 bg-blue-50">
        <h3 className="font-medium text-sm mb-2 text-primary">Các trường Webhook</h3>
        <div className="flex flex-wrap gap-1">
          {FACEBOOK_WEBHOOK_FIELDS.AD_ACCOUNT_DEFAULT.map((field) => (
            <span
              key={field}
              className="px-2 py-1 bg-primary-bg text-primary rounded text-xs font-medium"
            >
              {field}
            </span>
          ))}
        </div>
        <p className="text-xs text-primary mt-3">
          Các trường này sẽ được đăng ký khi nhấn nút &quot;Đăng ký Webhook&quot;
        </p>
      </div>

      {/* Help Text */}
      <div className="text-xs text-slate-500">
        <p>
          <strong>Lưu ý:</strong> Webhook sẽ được đăng ký với Facebook để nhận thông báo real-time
          về các thay đổi trong Ad Account như campaigns, adsets, ads...
        </p>
      </div>
    </div>
  )
}
