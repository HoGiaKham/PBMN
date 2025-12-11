"use client"

import type { FacebookWebhookStatus } from "@/features/facebook/types"
import {
  checkPageWebhookStatus,
  subscribePageWebhookWithDefaults,
  unsubscribePageWebhook,
  FACEBOOK_WEBHOOK_FIELDS,
} from "@/features/facebook/services/facebook-service"
import { ChannelWebhookStatusEnum } from "@/lib/shared/enums"
import { CHANNEL_WEBHOOK_STATUS_LABELS } from "@/lib/shared/options"
import {
  LuCircleCheck as CheckCircle,
  LuCircleX as XCircle,
  LuLoader as Loader2,
  LuBell as BellRing,
  LuBellOff as BellOff,
} from "react-icons/lu"
import clsx from "clsx"
import { useEffect, useState } from "react"
import { showToast } from "@/components/common/ToastMessage"

interface WebhookSettingsProps {
  pageId: string
  accessToken: string
  onWebhookStatusUpdate?: (pageId: string, webhookStatus: string) => void
}

export default function WebhookSettings({
  pageId,
  accessToken,
  onWebhookStatusUpdate,
}: WebhookSettingsProps) {
  const [webhookData, setWebhookData] = useState<FacebookWebhookStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [activeConnections, setActiveConnections] = useState<number>(0)

  // Load webhook data on mount
  useEffect(() => {
    loadWebhookData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId, accessToken])

  const loadWebhookData = async () => {
    if (!pageId || !accessToken) return

    try {
      setLoading(true)
      const result = await checkPageWebhookStatus(pageId, accessToken)

      const transformedResult: FacebookWebhookStatus = {
        status: result.webhookStatus || "UNKNOWN",
        message: result.message,
        subscribedApps: result.subscribedApps || [],
      }

      setWebhookData(transformedResult)
    } catch (error) {
      console.error("Lỗi khi kiểm tra webhook:", error)
      showToast({
        status: "failed",
        title: "Lỗi kiểm tra webhook",
        content: "Không thể tải thông tin webhook từ Facebook.",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatusConfig = () => {
    const status = webhookData?.status as ChannelWebhookStatusEnum

    const label =
      status && CHANNEL_WEBHOOK_STATUS_LABELS[status as ChannelWebhookStatusEnum]
        ? CHANNEL_WEBHOOK_STATUS_LABELS[status as ChannelWebhookStatusEnum]
        : CHANNEL_WEBHOOK_STATUS_LABELS[ChannelWebhookStatusEnum.UNKNOWN]

    switch (status) {
      case ChannelWebhookStatusEnum.ACTIVE:
        return {
          icon: <CheckCircle className="h-5 w-5 text-green-600" />,
          badgeClass: "bg-green-100 text-green-800",
          label,
        }
      case ChannelWebhookStatusEnum.INACTIVE:
        return {
          icon: <XCircle className="h-5 w-5 text-gray-400" />,
          badgeClass: "bg-gray-100 text-gray-800",
          label,
        }
      case ChannelWebhookStatusEnum.ERROR:
        return {
          icon: <XCircle className="h-5 w-5 text-red-600" />,
          badgeClass: "bg-red-100 text-red-800",
          label,
        }
      default:
        return {
          icon: <XCircle className="h-5 w-5 text-gray-400" />,
          badgeClass: "bg-gray-100 text-gray-800",
          label,
        }
    }
  }

  const statusConfig = getStatusConfig()

  const handleSubscribe = async () => {
    if (!pageId || !accessToken) return

    try {
      setActionLoading(true)
      const result = await subscribePageWebhookWithDefaults(pageId, accessToken, [
        ...FACEBOOK_WEBHOOK_FIELDS.PAGE_DEFAULT,
      ])

      if (result.success) {
        showToast({
          status: "success",
          title: "Đăng ký webhook thành công",
          content: "Webhook đã được kích hoạt cho trang này.",
        })
        await loadWebhookData()

        if (onWebhookStatusUpdate && result.webhookStatus) {
          onWebhookStatusUpdate(pageId, result.webhookStatus)
        }
      } else {
        showToast({
          status: "failed",
          title: "Đăng ký webhook thất bại",
          content: result.message || "Không thể đăng ký webhook.",
        })

        if (onWebhookStatusUpdate) {
          onWebhookStatusUpdate(pageId, ChannelWebhookStatusEnum.ERROR)
        }
      }
    } catch (error: any) {
      console.error("Lỗi khi đăng ký webhook:", error)
      showToast({
        status: "failed",
        title: "Lỗi đăng ký webhook",
        content: "Có lỗi xảy ra khi đăng ký webhook.",
      })

      if (onWebhookStatusUpdate) {
        onWebhookStatusUpdate(pageId, ChannelWebhookStatusEnum.ERROR)
      }
    } finally {
      setActionLoading(false)
    }
  }

  const handleUnsubscribe = async () => {
    if (!pageId || !accessToken) return

    try {
      setActionLoading(true)
      const result = await unsubscribePageWebhook({ pageId, accessToken })

      if (result.success) {
        showToast({
          status: "success",
          title: "Hủy đăng ký webhook thành công",
          content: "Webhook đã được vô hiệu hóa cho trang này.",
        })
        setActiveConnections(0)
        await loadWebhookData()

        if (onWebhookStatusUpdate && result.webhookStatus) {
          onWebhookStatusUpdate(pageId, result.webhookStatus)
        }
      } else {
        if (result.activeConnections && result.activeConnections > 0) {
          setActiveConnections(result.activeConnections)
        }

        showToast({
          status: "failed",
          title: "Hủy đăng ký webhook thất bại",
          content: result.message || "Không thể hủy đăng ký webhook.",
        })

        if (
          onWebhookStatusUpdate &&
          (!result.activeConnections || result.activeConnections === 0)
        ) {
          onWebhookStatusUpdate(pageId, ChannelWebhookStatusEnum.ERROR)
        }
      }
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Lỗi hủy đăng ký webhook",
        content: `${error?.message || "Có lỗi xảy ra khi hủy đăng ký webhook."}`,
      })
    } finally {
      setActionLoading(false)
    }
  }

  const isActive = webhookData?.status === ChannelWebhookStatusEnum.ACTIVE

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm text-gray-600">Đang tải dữ liệu webhook...</span>
        </div>
      </div>
    )
  }

  if (!webhookData) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-gray-500">Không có dữ liệu webhook</p>
      </div>
    )
  }

  const handleToggle = () => {
    if (actionLoading) return
    if (isActive) {
      handleUnsubscribe()
    } else {
      handleSubscribe()
    }
  }

  const isDisabled = actionLoading || (isActive && activeConnections > 0)

  return (
    <div className="space-y-4">
      {/* Status Card with Toggle */}
      <div className="p-5 bg-white rounded-df border border-line">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {statusConfig.icon}
            <div>
              <h4 className="font-semibold text-sm text-gray-900 mb-1">Webhook Subscription</h4>
              <p className="text-xs text-gray-500">
                {isActive ? "Webhook đang hoạt động" : "Webhook chưa được kích hoạt"}
              </p>
            </div>
          </div>

          {/* Modern Toggle Switch */}
          <button
            onClick={handleToggle}
            disabled={isDisabled}
            className={clsx(
              "relative inline-flex h-9 w-16 items-center rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
              isActive ? "bg-green-500 hover:bg-green-600" : "bg-gray-300 hover:bg-gray-400",
              isDisabled && "opacity-50 cursor-not-allowed",
              actionLoading && "cursor-wait",
            )}
            title={
              isDisabled
                ? activeConnections > 0
                  ? `Không thể tắt: còn ${activeConnections} tài khoản đang kết nối`
                  : "Đang xử lý..."
                : isActive
                  ? "Click để tắt webhook"
                  : "Click để bật webhook"
            }
          >
            {/* Toggle Circle */}
            <span
              className={clsx(
                "inline-flex h-7 w-7 transform items-center justify-center rounded-full bg-white shadow-lg transition-transform duration-300",
                isActive ? "translate-x-8" : "translate-x-1",
              )}
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-gray-600" />
              ) : isActive ? (
                <BellRing className="h-4 w-4 text-green-600" />
              ) : (
                <BellOff className="h-4 w-4 text-gray-400" />
              )}
            </span>
          </button>
        </div>

        {/* Message */}
        {webhookData.message && (
          <div className="mt-3 pt-3 border-t border-line">
            <p className="text-xs text-slate-500 leading-relaxed">{webhookData.message}</p>
          </div>
        )}
      </div>

      {/* Active Connections Warning */}
      {activeConnections > 0 && (
        <div className="bg-amber-50 border-l-4 border-amber-400 rounded-df p-4">
          <div className="flex items-start gap-3">
            <svg
              className="h-6 w-6 text-amber-600 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-900 mb-1">
                Không thể hủy đăng ký webhook
              </p>
              <p className="text-sm text-amber-800 leading-relaxed">
                Còn <span className="font-semibold">{activeConnections}</span> tài khoản đang kết
                nối đến trang này. Vui lòng ngắt kết nối tất cả tài khoản trước khi hủy đăng ký
                webhook.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Subscribed Apps */}
      <div className="p-4 bg-white rounded-df border border-line">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-semibold text-sm text-gray-900">Ứng dụng đã đăng ký</h4>
          <span className="px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold">
            {webhookData.subscribedApps?.length || 0}
          </span>
        </div>

        {webhookData.subscribedApps && webhookData.subscribedApps.length > 0 ? (
          <div className="space-y-3">
            {webhookData.subscribedApps.map((app) => (
              <div
                key={app.id}
                className="border border-line rounded-df p-4 bg-gray-50/50 hover:bg-gray-100/50 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <h5 className="font-semibold text-sm text-gray-900">{app.name}</h5>
                  <span className="text-xs text-gray-500 font-mono bg-gray-200 px-2 py-1 rounded">
                    {app.id}
                  </span>
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-600 mb-2">Các trường đã đăng ký:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {app.subscribedFields.map((field) => (
                      <span
                        key={field}
                        className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
              />
            </svg>
            <p className="mt-2 text-sm text-gray-500">Không có ứng dụng nào đăng ký webhook</p>
          </div>
        )}
      </div>
    </div>
  )
}
