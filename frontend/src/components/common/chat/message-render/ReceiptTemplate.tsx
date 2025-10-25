"use client"

import clsx from "clsx"
import { LuPackage as Package, LuMapPin as MapPin } from "react-icons/lu"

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
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount)
  }

  return (
    <div
      className={clsx(
        "max-w-sm rounded-lg border overflow-hidden shadow-sm",
        isOutbound ? "bg-blue-50 border-blue-200" : "bg-white border-slate-200",
      )}
    >
      {/* Header */}
      <div
        className={clsx(
          "px-4 py-3 border-b",
          isOutbound ? "bg-blue-100 border-blue-200" : "bg-slate-50 border-slate-200",
        )}
      >
        <div className="flex items-center gap-2 mb-1">
          <Package className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-bold text-slate-700">Đơn hàng #{payload.order_number}</span>
        </div>
        {payload.recipient_name && (
          <div className="text-xs text-slate-600">
            Khách hàng: <span className="font-semibold">{payload.recipient_name}</span>
          </div>
        )}
      </div>

      {/* Items */}
      {payload.elements && payload.elements.length > 0 && (
        <div className="px-4 py-3 border-b border-slate-200">
          <div className="text-xs font-semibold text-slate-700 mb-2">Sản phẩm:</div>
          <div className="space-y-2">
            {payload.elements.map((item, index) => (
              <div key={index} className="flex justify-between text-xs">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-700 truncate">{item.title}</div>
                  {item.subtitle && (
                    <div className="text-slate-500 text-[10px]">{item.subtitle}</div>
                  )}
                </div>
                <div className="text-right ml-2 flex-shrink-0">
                  <div className="text-slate-600">x{item.quantity}</div>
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
          <div className="space-y-1 text-xs">
            {payload.summary.subtotal !== undefined && (
              <div className="flex justify-between">
                <span className="text-slate-600">Tạm tính:</span>
                <span className="font-medium">{formatCurrency(payload.summary.subtotal)}</span>
              </div>
            )}
            {payload.summary.shipping_cost !== undefined && payload.summary.shipping_cost > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">Phí ship:</span>
                <span className="font-medium">{formatCurrency(payload.summary.shipping_cost)}</span>
              </div>
            )}
            {payload.summary.total_tax !== undefined && payload.summary.total_tax > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">Thuế:</span>
                <span className="font-medium">{formatCurrency(payload.summary.total_tax)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 border-t border-slate-200">
              <span className="font-semibold text-slate-700">Tổng cộng:</span>
              <span className="font-bold text-green-600 text-sm">
                {formatCurrency(payload.summary.total_cost)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Address */}
      {payload.address && (
        <div className="px-4 py-3 bg-slate-50">
          <div className="flex items-start gap-2">
            <MapPin className="w-3 h-3 text-slate-500 mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600 leading-relaxed">
              {[
                payload.address.street_1,
                payload.address.street_2,
                payload.address.city,
                payload.address.state,
                payload.address.country,
              ]
                .filter(Boolean)
                .join(", ")}
            </div>
          </div>
        </div>
      )}

      {/* Payment Method */}
      {payload.payment_method && (
        <div className="px-4 py-2 bg-slate-100">
          <div className="text-[10px] text-slate-500">
            Thanh toán:{" "}
            <span className="font-semibold text-slate-700">{payload.payment_method}</span>
          </div>
        </div>
      )}
    </div>
  )
}
