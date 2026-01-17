"use client"

import { memo, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { getOrderById } from "@/features/orders"
import { queryClientParams } from "@/lib/server"
import { formatDate } from "@/lib/server"
import type { IntegrationConfig } from "@/features/integration-config"
import CustomerDisplaySection from "./components/CustomerDisplaySection"
import OrderItemsSection from "./components/OrderItemsSection"
import OrderSummarySection from "./components/OrderSummarySection"
import CustomerInfoSection from "./components/CustomerInfoSection"
import ShippingConfigSection from "./components/ShippingConfigSection"
import PackageSummarySection from "./components/PackageSummarySection"
import OrderShipmentItemsSection from "./components/OrderShipmentItemsSection"
import NotesSection from "./components/NotesSection"

interface OrderShipmentViewProps {
  orderId: string
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
}

/**
 * Order Shipment View for Accounting - Read-only version
 * Chỉ hiển thị thông tin đơn hàng và vận đơn, không có chức năng update
 * Không sử dụng context hay hooks phức tạp, chỉ cần getOrderDetail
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
                <CustomerDisplaySection order={order} />
                <OrderItemsSection items={order.items || []} />
                <OrderSummarySection order={order} />
              </div>
            </div>

            {/* Right Column: Shipment Info - Config + Customer Info + Package Summary + Shipment Items + Notes */}
            <div className="h-full overflow-y-scroll custom-scrollbar">
              <div className="border-r border-line min-h-fit h-full">
                <ShippingConfigSection
                  order={order}
                  shipment={shipment}
                  selectedConfig={selectedConfig}
                  configs={configs}
                />
                <CustomerInfoSection order={order} shipment={shipment} />
                <PackageSummarySection items={shipment?.items || []} />
                <OrderShipmentItemsSection items={shipment?.items || []} />
                <NotesSection shipment={shipment} />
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
