"use client"

import { memo } from "react"
import { useOrderShipmentContext } from "../context/OrderShipmentContext"
import { getOrderStatusLabel } from "@/lib/shared/enums/order-status-config"
import { 
  getPaymentStatusLabel, 
  getPaymentMethodLabel 
} from "@/lib/shared/enums/order.enums"
import { formatCurrency } from "@/lib/shared/utils/format"

/**
 * Section hiển thị thông tin tổng quan của order
 */
const OrderSummarySection = memo(() => {
  const { order } = useOrderShipmentContext()

  if (!order) return null

  return (
    <section className="p-4 border-b border-line">
      <h6 className="mb-3 text-sm font-semibold text-slate-900">
        Thông tin đơn hàng
      </h6>
      
      <div className="space-y-3">
        {/* Order Status */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-600">Trạng thái đơn:</span>
          <span className="font-semibold text-slate-900">
            {getOrderStatusLabel(order.orderStatus)}
          </span>
        </div>

        {/* Order Type */}
        {order.orderType && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Loại đơn:</span>
            <span className="text-slate-900">{order.orderType}</span>
          </div>
        )}

        {/* Divider */}
        <div className="border-t border-slate-200 my-2" />

        {/* Financial Info */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Tạm tính:</span>
            <span className="text-slate-900">{formatCurrency(order.subtotal)}</span>
          </div>

          {order.discount > 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Giảm giá:</span>
              <span className="text-red-600">-{formatCurrency(order.discount)}</span>
            </div>
          )}

          {order.shippingFee > 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Phí vận chuyển:</span>
              <span className="text-slate-900">{formatCurrency(order.shippingFee)}</span>
            </div>
          )}

          {order.tax > 0 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Thuế:</span>
              <span className="text-slate-900">{formatCurrency(order.tax)}</span>
            </div>
          )}

          <div className="flex items-center justify-between text-sm font-semibold pt-2 border-t border-slate-200">
            <span className="text-slate-900">Tổng cộng:</span>
            <span className="text-primary text-base">{formatCurrency(order.totalAmount)}</span>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-slate-200 my-2" />

        {/* Payment Info */}
        {order.paymentStatus && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Thanh toán:</span>
            <span className="text-slate-900">{getPaymentStatusLabel(order.paymentStatus)}</span>
          </div>
        )}

        {order.paymentMethod && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Phương thức:</span>
            <span className="text-slate-900">{getPaymentMethodLabel(order.paymentMethod)}</span>
          </div>
        )}

        {order.paidAmount && order.paidAmount > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Đã thanh toán:</span>
            <span className="text-green-600 font-semibold">{formatCurrency(order.paidAmount)}</span>
          </div>
        )}

        {/* Shipping Info */}
        {(order.shippingMethod || order.shippingProvider || order.trackingNumber) && (
          <>
            <div className="border-t border-slate-200 my-2" />
            
            {order.shippingMethod && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Phương thức vận chuyển:</span>
                <span className="text-slate-900">{order.shippingMethod}</span>
              </div>
            )}

            {order.shippingProvider && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Đơn vị vận chuyển:</span>
                <span className="text-slate-900">{order.shippingProvider}</span>
              </div>
            )}

            {order.trackingNumber && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Mã vận đơn:</span>
                <span className="text-slate-900 font-mono text-xs">{order.trackingNumber}</span>
              </div>
            )}

            {/* Shipment Metadata - Show config, shop & service info */}
            {order.currentShipment?.metadata?.configName && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Cấu hình:</span>
                <span className="text-slate-900">{order.currentShipment.metadata.configName}</span>
              </div>
            )}

            {order.currentShipment?.metadata?.shopId && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Shop ID:</span>
                <span className="text-slate-900">{order.currentShipment.metadata.shopId}</span>
              </div>
            )}

            {order.currentShipment?.metadata?.serviceTypeId && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Service Type:</span>
                <span className="text-slate-900">{order.currentShipment.metadata.serviceTypeId}</span>
              </div>
            )}

            {order.currentShipment?.metadata?.fee?.total && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Phí vận chuyển (tính toán):</span>
                <span className="text-slate-900">{formatCurrency(order.currentShipment.metadata.fee.total)}</span>
              </div>
            )}
          </>
        )}

        {/* Notes */}
        {(order.notes || order.customerNote) && (
          <>
            <div className="border-t border-slate-200 my-2" />
            
            {order.notes && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-600">Ghi chú nội bộ:</span>
                <p className="text-sm text-slate-900 bg-slate-50 p-2 rounded border border-slate-200">
                  {order.notes}
                </p>
              </div>
            )}

            {order.customerNote && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-600">Ghi chú khách hàng:</span>
                <p className="text-sm text-slate-900 bg-amber-50 p-2 rounded border border-amber-200">
                  {order.customerNote}
                </p>
              </div>
            )}
          </>
        )}


        {/* Cancel reason if cancelled */}
        {order.cancelReason && (
          <>
            <div className="border-t border-slate-200 my-2" />
            <div className="space-y-1">
              <span className="text-xs font-semibold text-red-600">Lý do hủy:</span>
              <p className="text-sm text-slate-900 bg-red-50 p-2 rounded border border-red-200">
                {order.cancelReason}
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  )
})

OrderSummarySection.displayName = "OrderSummarySection"

export default OrderSummarySection

