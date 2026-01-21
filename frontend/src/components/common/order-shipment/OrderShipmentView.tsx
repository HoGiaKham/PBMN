"use client"

import { memo, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { getOrderById } from "@/features/orders"
import { queryClientParams } from "@/lib/server"
import { formatDate, formatViCurrency } from "@/lib/server"
import type { IntegrationConfig } from "@/features/integration-config"

interface OrderShipmentViewProps {
  orderId: string
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
}

/**
 * Order Shipment View - Read-only version
 * Chỉ hiển thị thông tin đơn hàng và vận đơn, không có chức năng update
 */
const OrderShipmentView = memo(
  ({ orderId, configs, loadingConfigs, onClose }: OrderShipmentViewProps) => {
    // Fetch order detail
    const { data: order, isLoading: isLoadingOrder } = useQuery({
      queryKey: ["orders", orderId, "detail"],
      queryFn: () => getOrderById(orderId),
      enabled: !!orderId,
      ...queryClientParams,
    })

    const shipment = useMemo(() => {
      return order?.currentShipment || order?.lastShipment
    }, [order])

    const selectedConfig = useMemo(() => {
      const configId = shipment?.metadata?.configId
      if (!configId) return null
      return configs.find((c) => c.id === configId) || null
    }, [shipment, configs])

    if (isLoadingOrder || loadingConfigs) {
      return (
        <div className="flex flex-col min-w-[90vw] min-h-[90vh]">
          <div className="w-full h-full flex items-center justify-center text-slate-500">
            {isLoadingOrder && "Đang tải thông tin đơn hàng..."}
            {!isLoadingOrder && loadingConfigs && "Đang tải cấu hình vận chuyển..."}
          </div>
        </div>
      )
    }

    if (!order) {
      return (
        <div className="flex flex-col min-w-[90vw] min-h-[90vh]">
          <div className="w-full h-full flex items-center justify-center text-slate-500">
            Không tìm thấy thông tin đơn hàng
          </div>
        </div>
      )
    }

    const customer = order.customer
    const customerName = customer?.name || ""
    const customerPhone = order.customerPhone || customer?.phones?.[0]?.national || ""
    const customerAddress = order.shippingAddressLine || ""

    const totalAmount = order.totalAmount || 0
    const shippingFee = order.shippingFee || 0
    const discountAmount = order.discount || 0
    const finalAmount = totalAmount + shippingFee - discountAmount

    return (
      <div className="flex flex-col min-w-[90vw]">
        {/* Header */}
        <div className="border-b border-line p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Thông tin vận đơn - Đơn #{order.orderNumber}
              </h2>
              {shipment?.trackingNumber && (
                <p className="text-sm text-gray-600 mt-1">
                  Mã vận đơn: <span className="font-medium">{shipment.trackingNumber}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded border border-line text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
            >
              Đóng
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-hidden">
          <div className="grid grid-cols-[2fr_3fr] h-[75vh]">
            {/* Left Column: Customer & Address + Items + Summary */}
            <div className="h-full border-r border-line overflow-y-scroll custom-scrollbar">
              <div className="border-r border-line min-h-fit h-full">
                {/* Customer Info Section */}
                <section className="p-4 border-b border-line">
                  <h6 className="mb-3 text-sm font-semibold text-slate-900">
                    Thông tin khách hàng
                  </h6>
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600">Tên khách hàng</label>
                        <input
                          type="text"
                          value={customerName}
                          className="input-normal bg-slate-100 cursor-not-allowed"
                          disabled
                          readOnly
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
                        <input
                          type="text"
                          value={customerPhone}
                          className="input-normal bg-slate-100 cursor-not-allowed"
                          disabled
                          readOnly
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600">Địa chỉ</label>
                        <textarea
                          value={customerAddress}
                          className="input-normal bg-slate-100 cursor-not-allowed min-h-[80px]"
                          disabled
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* Order Items Section */}
                <section className="p-4 border-b border-line">
                  <h6 className="mb-3 text-sm font-semibold text-slate-900">Sản phẩm</h6>
                  <div className="space-y-2">
                    {order.items && order.items.length > 0 ? (
                      order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2 bg-slate-50 rounded"
                        >
                          <div className="flex-1">
                            <div className="text-xs font-medium text-gray-900">
                              {item.subtitle ? `${item.title} - ${item.subtitle}` : item.title}
                              {item.isGift ? " (Hàng tặng)" : ""}
                            </div>
                            <div className="text-xs text-gray-600 mt-0.5">
                              SL: {item.quantity} x {formatViCurrency(item.price)}
                            </div>
                          </div>
                          <div className="text-xs font-semibold text-gray-900">
                            {formatViCurrency((item.price || 0) * (item.quantity || 0))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-xs text-gray-500 text-center py-4">
                        Chưa có sản phẩm
                      </div>
                    )}
                  </div>
                </section>

                {/* Order Summary Section */}
                <section className="p-4">
                  <h6 className="mb-3 text-sm font-semibold text-slate-900">Tổng kết</h6>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-600">Tổng tiền hàng:</span>
                      <span className="font-medium text-gray-900">{formatViCurrency(totalAmount)}</span>
                    </div>
                    {shippingFee > 0 && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Phí vận chuyển:</span>
                        <span className="font-medium text-gray-900">
                          {formatViCurrency(shippingFee)}
                        </span>
                      </div>
                    )}
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-600">Giảm giá:</span>
                        <span className="font-medium text-red-600">
                          -{formatViCurrency(discountAmount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-xs pt-2 border-t border-line">
                      <span className="font-semibold text-gray-900">Tổng cộng:</span>
                      <span className="font-bold text-primary text-base">
                        {formatViCurrency(finalAmount)}
                      </span>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            {/* Right Column: Shipment Info */}
            <div className="h-full overflow-y-scroll custom-scrollbar">
              <div className="border-r border-line min-h-fit h-full p-4 space-y-6">
                {/* Shipment Info */}
                {shipment ? (
                  <div className="space-y-4">
                    <h3 className="text-base font-semibold text-gray-900 border-b border-line pb-2">
                      Thông tin vận đơn
                    </h3>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Đơn vị vận chuyển
                        </label>
                        <div className="text-sm text-gray-900">
                          {selectedConfig
                            ? `${selectedConfig.provider} - ${selectedConfig.name}`
                            : shipment.shippingProvider || "-"}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Trạng thái
                        </label>
                        <div className="text-sm text-gray-900">{shipment.status || "-"}</div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Mã vận đơn
                        </label>
                        <div className="text-sm text-gray-900 font-mono">
                          {shipment.trackingNumber || "-"}
                        </div>
                      </div>

                      {shipment.createdAt && (
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Ngày tạo
                          </label>
                          <div className="text-sm text-gray-900">
                            {formatDate(shipment.createdAt, "HH:mm dd/MM/yyyy")}
                          </div>
                        </div>
                      )}

                      {shipment.creator && (
                        <div>
                          <label className="block text-xs font-medium text-gray-700 mb-1">
                            Người tạo
                          </label>
                          <div className="text-sm text-gray-900">
                            {shipment.creator.fullName || "-"}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">Chưa có thông tin vận đơn</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  },
)

OrderShipmentView.displayName = "OrderShipmentView"

export default OrderShipmentView
