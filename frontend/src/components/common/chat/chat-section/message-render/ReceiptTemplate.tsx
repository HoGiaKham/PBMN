"use client"

import { PaymentMethod, PaymentMethodMap } from "@/features/orders"
import { LOCALE } from "@/lib/constants"
import clsx from "clsx"
import { LuPackage as Package } from "react-icons/lu"

interface ReceiptTemplateProps {
  attachment: {
    type: string
    payload: {
      template_type?: string
      recipient_name?: string
      order_number?: string
      currency?: string
      payment_method?: string
      summary?: {
        subtotal?: number
        shipping_cost?: number
        total_tax?: number
        total_cost: number
      }
      elements?: Array<{
        title: string
        subtitle?: string
        quantity: number
        price: number
      }>
      address?: {
        street_1?: string
        street_2?: string
        city?: string
        state?: string
        postal_code?: string
        country?: string
      }
    }
  }
  direction: "inbound" | "outbound"
}

/**
 * Component render Receipt Template từ Facebook
 */
export default function ReceiptTemplate({ attachment, direction }: ReceiptTemplateProps) {
  const isOutbound = direction === "outbound"
  const payload = attachment.payload

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: "VND",
    }).format(amount)
  }

  return (
    <div
      className={clsx(
        "max-w-[380px] min-w-[380px] rounded-md border overflow-hidden",
        isOutbound ? "bg-blue-50 border-blue-200" : "bg-white border-slate-200",
      )}
    >
      {/* Header */}
      <div
        className={clsx(
          "px-4 py-2.5 border-b",
          isOutbound ? "bg-blue-100 border-blue-200" : "bg-slate-50 border-slate-200",
        )}
      >
        <div className="flex items-center gap-2.5">
          <Package className="w-4.5 h-4.5 text-blue-600" />
          <span className="text-[0.95rem] font-bold text-slate-700">
            Đơn hàng #{payload.order_number}
          </span>
        </div>
      </div>

      {/* Items */}
      {payload.elements && payload.elements.length > 0 && (
        <div className="px-4 py-3 border-b border-slate-200">
          <div className="text-[0.9rem] font-semibold text-slate-700 mb-2">Sản phẩm:</div>
          <div className="space-y-2">
            {payload.elements.map((item, index) => (
              <div key={index} className="flex justify-between items-start text-[0.0.85rem]">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-700 truncate leading-6">{item.title}</div>
                </div>
                <div className="text-right ml-2 shrink-0">
                  <div className="text-slate-600 leading-6">x{item.quantity}</div>
                  <div className="font-semibold text-slate-700">
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary */}
      {payload.summary && (
        <div className="px-4 py-3 border-b border-slate-200">
          <div className="space-y-3 text-[0.85rem]">
            {payload.summary.subtotal !== undefined && (
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Tạm tính:</span>
                <span className="font-medium">{formatCurrency(payload.summary.subtotal)}</span>
              </div>
            )}
            {payload.summary.shipping_cost !== undefined && payload.summary.shipping_cost > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Phí vận chuyển:</span>
                <span className="font-medium">{formatCurrency(payload.summary.shipping_cost)}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-700">Tổng cộng:</span>
              <span className="font-bold text-green-800 text-[1rem]">
                {formatCurrency(payload.summary.total_cost)}
              </span>
            </div>
          </div>
        </div>
      )}
      {payload.recipient_name && (
        <div className="px-4 py-3 bg-slate-50 text-[0.85rem] tracking-tight text-slate-700">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-[80px] leading-6">Khách hàng:</p>
            <p className="text-right font-semibold text-slate-700 leading-6">
              {payload.recipient_name}
            </p>
          </div>

          {payload.address && (
            <div className="mt-2 flex items-start justify-between gap-2">
              <p className="min-w-[80px] leading-6">Địa chỉ:</p>
              <p className="text-right font-semibold text-slate-700 leading-6">
                {payload.address.street_1}, {payload.address.street_2}, {payload.address.city},{" "}
                {payload.address.state}, {payload.address.country}
              </p>
            </div>
          )}

          {/* Payment Method */}
          {payload.payment_method && (
            <div className="mt-2 flex items-start justify-between gap-2">
              <p className="min-w-[80px] leading-6">Thanh toán:</p>
              <p className="text-right font-semibold text-slate-700 leading-6">
                {PaymentMethodMap[payload.payment_method as PaymentMethod]?.label ||
                  payload.payment_method}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
