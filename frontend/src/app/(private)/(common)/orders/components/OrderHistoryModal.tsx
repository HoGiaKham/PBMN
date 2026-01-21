"use client"

import { useQuery } from "@tanstack/react-query"
import Modal from "@/components/common/modal/Modal"
import { getOrderHistory, type OrderHistoryResponse } from "@/features/orders"
import { formatDate } from "@/lib/server"
import { ORDER_STATUS_CONFIG } from "@/lib/shared/enums"
import { SHIPMENT_STATUS_CONFIG } from "@/lib/shared/enums"
import { LuLoader, LuHistory } from "react-icons/lu"
import clsx from "clsx"
import Badge from "@/components/common/Badge"

interface OrderHistoryModalProps {
  open: boolean
  orderId: string | null
  onClose: () => void
}

export default function OrderHistoryModal({ open, orderId, onClose }: OrderHistoryModalProps) {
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

  const renderHistoryItem = (
    item: (typeof orderHistory)[0] | (typeof shipmentHistory)[0],
    isOrderHistory: boolean,
  ) => {
    const statusConfig = isOrderHistory
      ? item.newStatus
        ? ORDER_STATUS_CONFIG[item.newStatus as keyof typeof ORDER_STATUS_CONFIG]
        : null
      : item.newStatus
        ? SHIPMENT_STATUS_CONFIG[item.newStatus as keyof typeof SHIPMENT_STATUS_CONFIG]
        : null

    return (
      <div key={item.id} className="border-l-2 border-gray-200 pl-4 pb-4 last:pb-0">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            {statusConfig && (
              <div className="flex items-center gap-2 mb-1">
                <Badge
                  colorClasses={
                    isOrderHistory
                      ? (statusConfig as any).badgeColor ||
                        "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
                      : (statusConfig as any).bgColor
                        ? `${(statusConfig as any).bgColor} ${(statusConfig as any).textColor} ring-1 ring-slate-200`
                        : "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
                  }
                >
                  {statusConfig.label || item.newStatus}
                </Badge>
              </div>
            )}
            <p className="text-sm text-gray-900 font-medium mb-1">
              {item.description || item.action}
            </p>
            {item.oldStatus && item.newStatus && (
              <p className="text-xs text-gray-600 mb-1">
                {item.oldStatus} → {item.newStatus}
              </p>
            )}
            <p className="text-xs text-gray-500">
              {formatDate(item.createdAt, "HH:mm:ss dd/MM/yyyy")}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Modal isOpen={open} onClose={onClose} title="Lịch sử đơn hàng">
      <div className="grid grid-cols-2 w-[60vw]">
        {/* Cột trái: Lịch sử đơn hàng */}
        <div className="flex flex-col h-[70vh] overflow-y-scroll custom-scrollbar p-4 border-r border-line">
          <div className="mb-3 pb-2 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">Lịch sử đơn hàng</h3>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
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
              <div className="space-y-4">
                {orderHistory.map((item) => renderHistoryItem(item, true))}
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Lịch sử vận đơn */}
        <div className="flex flex-col h-[70vh] overflow-y-scroll custom-scrollbar p-4">
          <div className="mb-3 pb-2 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">Lịch sử vận đơn</h3>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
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
              <div className="space-y-4">
                {shipmentHistory.map((item) => renderHistoryItem(item, false))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
