"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import Modal from "@/components/common/modal/Modal"
import { getOrderHistory, type OrderHistoryResponse } from "@/features/orders"
import { formatDate } from "@/lib/server"
import { ORDER_STATUS_CONFIG } from "@/lib/shared/enums"
import { SHIPMENT_STATUS_CONFIG } from "@/lib/shared/enums"
import { LuLoader, LuHistory } from "react-icons/lu"
import Badge from "@/components/common/Badge"
import clsx from "clsx"

interface OrderHistoryModalProps {
  open: boolean
  orderId: string | null
  onClose: () => void
}

export default function OrderHistoryModal({ open, orderId, onClose }: OrderHistoryModalProps) {
  const [activeTab, setActiveTab] = useState<"order" | "shipment">("order")

  const { data, isLoading } = useQuery<OrderHistoryResponse>({
    queryKey: ["order-history", orderId],
    queryFn: () => getOrderHistory(orderId!),
    enabled: open && !!orderId,
  })

  if (!orderId) {
    return null
  }

  const orderHistory = data?.orderHistory || []
  const shipmentHistory = data?.shipmentHistory || []

  const getSourceLabel = (source?: string) => {
    if (source === "internal") return "Từ hệ thống nội bộ"
    if (source === "webhook") return "Từ đơn vị vận chuyển"
    if (source === "system") return "Hệ thống tự động"
    return null
  }

  const getUserDisplayName = (item: (typeof orderHistory)[0] | (typeof shipmentHistory)[0]) => {
    const user = "changer" in item ? item.changer : "changedByUser" in item ? item.changedByUser : null
    if (!user) return null
    return user.fullName || user.username || null
  }

  const getStatusConfig = (item: (typeof orderHistory)[0] | (typeof shipmentHistory)[0], isOrderHistory: boolean) => {
    if (!item.newStatus) return null
    return isOrderHistory
      ? ORDER_STATUS_CONFIG[item.newStatus as keyof typeof ORDER_STATUS_CONFIG]
      : SHIPMENT_STATUS_CONFIG[item.newStatus as keyof typeof SHIPMENT_STATUS_CONFIG]
  }

  const getStatusBadgeColor = (statusConfig: any, isOrderHistory: boolean) => {
    if (isOrderHistory) {
      return (statusConfig as any)?.badgeColor || "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
    }
    return (statusConfig as any)?.bgColor
      ? `${(statusConfig as any).bgColor} ${(statusConfig as any).textColor} ring-1 ring-slate-200`
      : "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
  }

  return (
    <Modal isOpen={open} onClose={onClose} title="Lịch sử đơn hàng">
      <div className="flex flex-col w-[60vw] p-4 gap-3">
        {/* Tabs */}
        <div className="flex gap-2 border-b border-line">
          <button
            type="button"
            onClick={() => setActiveTab("order")}
            className={clsx(
              "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-[1px]",
              activeTab === "order"
                ? "text-primary border-primary"
                : "text-gray-600 border-transparent hover:text-gray-900"
            )}
          >
            Lịch sử đơn hàng
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("shipment")}
            className={clsx(
              "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-[1px]",
              activeTab === "shipment"
                ? "text-primary border-primary"
                : "text-gray-600 border-transparent hover:text-gray-900"
            )}
          >
            Lịch sử vận đơn
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex flex-col flex-1 min-h-0">
          {activeTab === "order" && (
            <div className="flex-1 overflow-auto custom-scrollbar border border-line rounded-lg">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <LuLoader className="animate-spin text-primary" size={24} />
                </div>
              ) : orderHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                  <LuHistory size={32} className="mb-2 opacity-50" />
                  <p className="text-xs">Chưa có lịch sử</p>
                </div>
              ) : (
                <table className="w-full text-xs border-separate border-spacing-0">
                  <thead className="bg-slate-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[160px]">Thời gian</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[150px]">Trạng thái</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line">Mô tả</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[180px]">Thay đổi</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[160px]">Người thay đổi</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[180px]">Nguồn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orderHistory.map((item) => {
                      const statusConfig = getStatusConfig(item, true)
                      const userDisplayName = getUserDisplayName(item)
                      const sourceLabel = getSourceLabel(item.source)

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 border-b border-line">
                          <td className="px-2 py-2 text-gray-600 whitespace-nowrap w-[160px]">
                            {formatDate(item.createdAt, "HH:mm:ss dd/MM/yyyy")}
                          </td>
                          <td className="px-2 py-2 w-[150px]">
                            {statusConfig && (
                              <Badge colorClasses={getStatusBadgeColor(statusConfig, true)}>
                                {statusConfig.label || item.newStatus}
                              </Badge>
                            )}
                          </td>
                          <td className="px-2 py-2 text-gray-900">
                            {item.description || item.action}
                          </td>
                          <td className="px-2 py-2 text-gray-600 w-[180px]">
                            {item.oldStatus && item.newStatus ? (
                              <span className="text-xs">
                                {item.oldStatus} → {item.newStatus}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-gray-600 w-[160px]">
                            {userDisplayName ? (
                              <span className="font-medium">{userDisplayName}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-gray-500 w-[180px]">
                            {sourceLabel || <span className="text-gray-400">-</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === "shipment" && (
            <div className="flex-1 overflow-auto custom-scrollbar border border-line rounded-lg">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <LuLoader className="animate-spin text-primary" size={24} />
                </div>
              ) : shipmentHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                  <LuHistory size={32} className="mb-2 opacity-50" />
                  <p className="text-xs">Chưa có lịch sử</p>
                </div>
              ) : (
                <table className="w-full text-xs border-separate border-spacing-0">
                  <thead className="bg-slate-50 sticky top-0 z-10">
                    <tr>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[160px]">Thời gian</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[150px]">Trạng thái</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line">Mô tả</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[180px]">Thay đổi</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[160px]">Người thay đổi</th>
                      <th className="px-2 py-2 text-left font-semibold border-b border-line w-[180px]">Nguồn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shipmentHistory.map((item) => {
                      const statusConfig = getStatusConfig(item, false)
                      const userDisplayName = getUserDisplayName(item)
                      const sourceLabel = getSourceLabel(item.source)

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 border-b border-line">
                          <td className="px-2 py-2 text-gray-600 whitespace-nowrap w-[160px]">
                            {formatDate(item.createdAt, "HH:mm:ss dd/MM/yyyy")}
                          </td>
                          <td className="px-2 py-2 w-[150px]">
                            {statusConfig && (
                              <Badge colorClasses={getStatusBadgeColor(statusConfig, false)}>
                                {statusConfig.label || item.newStatus}
                              </Badge>
                            )}
                          </td>
                          <td className="px-2 py-2 text-gray-900">
                            {item.description || item.action}
                          </td>
                          <td className="px-2 py-2 text-gray-600 w-[180px]">
                            {item.oldStatus && item.newStatus ? (
                              <span className="text-xs">
                                {item.oldStatus} → {item.newStatus}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-gray-600 w-[160px]">
                            {userDisplayName ? (
                              <span className="font-medium">{userDisplayName}</span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-2 py-2 text-gray-500 w-[180px]">
                            {sourceLabel || <span className="text-gray-400">-</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
