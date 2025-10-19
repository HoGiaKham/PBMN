"use client"

import { FacebookWebhookStatus } from "@/features/facebook/types"
import {
  checkPageWebhookStatus,
  subscribePageWebhookWithDefaults,
  unsubscribePageWebhook,
  FACEBOOK_WEBHOOK_FIELDS,
} from "@/features/facebook/services/facebook-service"
import Modal from "@/components/common/modal/Modal"
import { CheckCircle, XCircle, Loader2, Play, Square } from "lucide-react"
import clsx from "clsx"
import { useEffect, useState } from "react"
import { showToast } from "@/components/common/ToastMessage"
import Button from "@/components/common/button/Button"

interface WebhookDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  channelId: number | null
  pageId: string | null
  accessToken: string | null
}

export default function WebhookDetailsModal({
  isOpen,
  onClose,
  channelId,
  pageId,
  accessToken,
}: WebhookDetailsModalProps) {
  const [webhookData, setWebhookData] = useState<FacebookWebhookStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Load webhook data when modal opens
  useEffect(() => {
    if (isOpen && pageId && accessToken) {
      loadWebhookData()
    } else {
      // Reset data when modal closes
      setWebhookData(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, pageId, accessToken])

  const loadWebhookData = async () => {
    if (!pageId || !accessToken) return

    try {
      setLoading(true)
      const result = await checkPageWebhookStatus(pageId, accessToken)

      // Transform response to match old interface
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
    const status = webhookData?.status
    switch (status) {
      case "ACTIVE":
        return {
          icon: <CheckCircle className="h-5 w-5 text-green-600" />,
          badgeClass: "bg-green-100 text-green-800",
          label: "Hoạt động",
        }
      case "INACTIVE":
        return {
          icon: <XCircle className="h-5 w-5 text-gray-400" />,
          badgeClass: "bg-gray-100 text-gray-800",
          label: "Không hoạt động",
        }
      case "ERROR":
        return {
          icon: <XCircle className="h-5 w-5 text-red-600" />,
          badgeClass: "bg-red-100 text-red-800",
          label: "Lỗi",
        }
      default:
        return {
          icon: <XCircle className="h-5 w-5 text-gray-400" />,
          badgeClass: "bg-gray-100 text-gray-800",
          label: "Không xác định",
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
        await loadWebhookData() // Refresh data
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
        await loadWebhookData() // Refresh data
      } else {
        showToast({
          status: "failed",
          title: "Hủy đăng ký webhook thất bại",
          content: result.message || "Không thể hủy đăng ký webhook.",
        })
      }
    } catch (error: any) {
      console.error("Lỗi khi hủy đăng ký webhook:", error)
      showToast({
        status: "failed",
        title: "Lỗi hủy đăng ký webhook",
        content: "Có lỗi xảy ra khi hủy đăng ký webhook.",
      })
    } finally {
      setActionLoading(false)
    }
  }

  const isActive = webhookData?.status === "ACTIVE"

  return (
    <Modal title={`Chi tiết Webhook ${channelId}`} isOpen={isOpen} onClose={onClose}>
      <div className="p-4 w-[60vw] h-[60vh]">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Đang tải dữ liệu webhook...</span>
            </div>
          </div>
        ) : webhookData ? (
          <div className="space-y-4">
            {/* Status and Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-medium">Trạng thái:</span>
                <span
                  className={clsx(
                    "px-2 py-1 rounded-full text-xs font-medium",
                    statusConfig.badgeClass,
                  )}
                >
                  {statusConfig.label}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                {!isActive && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSubscribe}
                    disabled={actionLoading}
                    className="flex items-center gap-1"
                  >
                    <Play className="h-4 w-4" />
                    {actionLoading ? "Đang xử lý..." : "Đăng ký"}
                  </Button>
                )}

                {isActive && (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={handleUnsubscribe}
                    disabled={actionLoading}
                    className="flex items-center gap-1"
                  >
                    <Square className="h-4 w-4" />
                    {actionLoading ? "Đang xử lý..." : "Hủy đăng ký"}
                  </Button>
                )}
              </div>
            </div>

            {/* Message */}
            <div>
              <span className="font-medium">Thông báo:</span>
              <p className="text-sm text-gray-600 mt-1">{webhookData.message}</p>
            </div>

            {/* Subscribed Apps */}
            <div>
              <span className="font-medium">
                Ứng dụng đã đăng ký ({webhookData.subscribedApps?.length || 0}):
              </span>
              {webhookData.subscribedApps && webhookData.subscribedApps.length > 0 ? (
                <div className="mt-2 space-y-3">
                  {webhookData.subscribedApps.map((app) => (
                    <div key={app.id} className="border border-line rounded-lg p-3 bg-gray-50">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-sm">{app.name}</h4>
                        <span className="text-xs text-gray-500">ID: {app.id}</span>
                      </div>
                      <div>
                        <span className="text-xs font-medium text-gray-600">
                          Các trường đã đăng ký:
                        </span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {app.subscribedFields.map((field) => (
                            <span
                              key={field}
                              className="px-2 py-1 bg-gray-200 text-gray-700 rounded text-xs font-medium"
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
                <p className="text-sm text-gray-500 mt-1">Không có ứng dụng nào đăng ký webhook</p>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">Không có dữ liệu webhook</p>
          </div>
        )}
      </div>
    </Modal>
  )
}
