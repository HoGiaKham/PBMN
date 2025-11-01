"use client"

import Button from "@/components/common/button/Button"
import { Order, ORDER_STATUS_CONFIG, PAYMENT_STATUS_CONFIG } from "@/features/orders"
import { formatCurrency, formatDate, formatViCurrency } from "@/lib/server"
import clsx from "clsx"

type OrderModalFormProps = {
  order?: Order
  onClose: () => void
  onSuccess: () => void
}

export default function OrderModalForm({
  order,
  onClose,
  onSuccess,
}: OrderModalFormProps) {
  if (!order) {
    return (
      <div className="w-[75vw] bg-white rounded-md p-6 text-center text-gray-500">
        Không có thông tin đơn hàng
      </div>
    )
  }

  const statusConfig = ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
  const paymentConfig = PAYMENT_STATUS_CONFIG[order.paymentStatus as keyof typeof PAYMENT_STATUS_CONFIG]

  return (
    <div className="w-[75vw] bg-white rounded-md">
      <div className="max-h-[80vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-line p-6 bg-slate-50">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Đơn hàng #{order.orderNumber}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {formatDate(order.createdAt, "dd/MM/yyyy HH:mm")}
              </p>
            </div>
            <div className="text-right">
              <span
                className={clsx(
                  "inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium",
                  statusConfig?.color || "bg-gray-100 text-gray-700"
                )}
              >
                {statusConfig?.icon && <span>{statusConfig.icon}</span>}
                <span>{statusConfig?.label || order.orderStatus}</span>
              </span>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-500">Khách hàng:</span>
              <span className="ml-2 font-medium">{order.customer?.name || "—"}</span>
            </div>
            <div>
              <span className="text-slate-500">Người tạo:</span>
              <span className="ml-2 font-medium">{order.creator?.fullName || "—"}</span>
            </div>
            <div>
              <span className="text-slate-500">Thanh toán:</span>
              <span
                className={clsx(
                  "ml-2 font-medium",
                  paymentConfig?.color || "text-gray-600"
                )}
              >
                {paymentConfig?.label || order.paymentStatus}
              </span>
            </div>
            {order.paymentMethod && (
              <div>
                <span className="text-slate-500">Phương thức:</span>
                <span className="ml-2 font-medium">{order.paymentMethod}</span>
              </div>
            )}
          </div>
        </div>

        {/* Items */}
        <div className="p-6">
          <h3 className="text-lg font-semibold mb-4">Danh sách sản phẩm</h3>
          <div className="border border-line rounded-lg overflow-hidden">
            <div className="bg-slate-50 border-b border-line px-4 py-3 grid grid-cols-12 gap-4 text-sm font-medium text-slate-700">
              <div className="col-span-1">STT</div>
              <div className="col-span-4">Sản phẩm</div>
              <div className="col-span-2 text-center">Đơn giá</div>
              <div className="col-span-1 text-center">SL</div>
              <div className="col-span-2 text-right">Thành tiền</div>
            </div>
            <div className="divide-y divide-line">
              {order.items?.map((item, index) => (
                <div
                  key={item.id}
                  className="px-4 py-4 grid grid-cols-12 gap-4 text-sm hover:bg-slate-50 transition-colors"
                >
                  <div className="col-span-1 flex items-center text-slate-600">
                    {index + 1}
                  </div>
                  <div className="col-span-4">
                    <div className="font-medium text-slate-900">{item.title}</div>
                    {item.subtitle && (
                      <div className="text-xs text-slate-500 mt-1">{item.subtitle}</div>
                    )}
                    {item.sku && (
                      <div className="text-xs text-slate-400 mt-1">SKU: {item.sku}</div>
                    )}
                  </div>
                  <div className="col-span-2 flex items-center justify-center text-slate-900">
                    {formatCurrency(item.price)}
                  </div>
                  <div className="col-span-1 flex items-center justify-center text-slate-700 font-medium">
                    {item.quantity}
                  </div>
                  <div className="col-span-2 flex items-center justify-end text-slate-900 font-medium">
                    {formatCurrency(item.total)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="mt-6 border-t border-line pt-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Tạm tính:</span>
                <span>{formatViCurrency(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Giảm giá:</span>
                  <span className="text-red-600">-{formatViCurrency(order.discount)}</span>
                </div>
              )}
              {order.shippingFee > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Phí vận chuyển:</span>
                  <span>{formatViCurrency(order.shippingFee)}</span>
                </div>
              )}
              {order.tax > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Thuế:</span>
                  <span>{formatViCurrency(order.tax)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-primary border-t border-line pt-2">
                <span>Tổng cộng:</span>
                <span>{formatViCurrency(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          {order.shippingAddress && (
            <div className="mt-6 pt-4 border-t border-line">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">Địa chỉ giao hàng</h3>
              <div className="text-sm text-slate-600 space-y-1">
                {order.shippingAddress.street1 && <div>{order.shippingAddress.street1}</div>}
                {order.shippingAddress.street2 && <div>{order.shippingAddress.street2}</div>}
                <div>
                  {[order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.postalCode]
                    .filter(Boolean)
                    .join(", ")}
                </div>
                {order.shippingAddress.country && <div>{order.shippingAddress.country}</div>}
              </div>
            </div>
          )}

          {/* Notes */}
          {(order.notes || order.customerNote) && (
            <div className="mt-6 pt-4 border-t border-line">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">Ghi chú</h3>
              <div className="space-y-3 text-sm">
                {order.notes && (
                  <div>
                    <div className="text-slate-500 mb-1">Ghi chú nội bộ:</div>
                    <div className="text-slate-700 bg-slate-50 p-3 rounded border border-line">
                      {order.notes}
                    </div>
                  </div>
                )}
                {order.customerNote && (
                  <div>
                    <div className="text-slate-500 mb-1">Ghi chú khách hàng:</div>
                    <div className="text-slate-700 bg-slate-50 p-3 rounded border border-line">
                      {order.customerNote}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-line flex justify-end gap-3 p-4 bg-slate-50">
        <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </div>
  )
}
