"use client"

import { getPaymentMethodLabel, getPaymentStatusLabel } from "@/lib/shared/enums/order.enums"
import { formatCurrency } from "@/lib/server/formatCurrency"
import { memo } from "react"
import type { Order } from "@/features/orders"
import { format } from "date-fns"

interface OrderSummarySectionProps {
  order: Order | null
}

/**
 * Section hiển thị thông tin tổng quan của order (read-only)
 * Không có chức năng thêm ghi chú
 */
const OrderSummarySection = memo(({ order }: OrderSummarySectionProps) => {
  if (!order) return null

  return (
    <section className="p-4">
      <h6 className="mb-3 text-sm font-semibold text-slate-900">Thông tin đơn hàng</h6>

      <div className="space-y-3">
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
            <span className="text-slate-900 min-w-max">Tổng cộng:</span>
            <span className="text-primary text-base">{formatCurrency(order.totalAmount)}</span>
          </div>
        </div>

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

        {/* Notes */}
        {order.customerNote && (
          <div className="flex items-start gap-2">
            <span className="text-[0.75rem] font-semibold text-slate-600 shrink-0 min-w-[140px]">
              Ghi chú khách hàng:
            </span>
            <p className="text-[0.75rem] text-slate-900">{order.customerNote}</p>
          </div>
        )}

        {/* Internal Notes - Read-only */}
        {order.internalNotes && order.internalNotes.length > 0 && (
          <>
            <div className="border-t border-slate-200 my-2" />
            <div className="space-y-2">
              <h6 className="text-[0.75rem] font-semibold text-slate-900">Ghi chú nội bộ</h6>
              <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar">
                {order.internalNotes.map((note, index) => (
                  <div
                    key={index}
                    className="p-2 bg-slate-50 rounded border border-slate-200 text-[0.75rem]"
                  >
                    <p className="text-slate-900 mb-1">{note.content}</p>
                    <div className="flex items-center gap-2 text-slate-500 text-[0.7rem]">
                      <span>{note.fullName || note.username || "Người dùng"}</span>
                      <span>•</span>
                      <span>{format(new Date(note.createdAt), "dd/MM/yyyy HH:mm")}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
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
