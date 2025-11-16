"use client"

import Button from "@/components/common/button/Button"
import {
  Customer,
  CUSTOMER_SOURCE_CONFIG,
  CUSTOMER_TYPE_CONFIG,
  CUSTOMER_STATUS_CONFIG,
} from "@/features/customers"
import { getOrdersByCustomerId, Order, ORDER_STATUS_CONFIG } from "@/features/orders"
import { formatDate, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import clsx from "clsx"
import { LuPhone, LuMail, LuMapPin, LuFileText } from "react-icons/lu"

type CustomerModalFormProps = {
  customer?: Customer
  onClose: () => void
}

export default function CustomerModalForm({
  customer,
  onClose,
}: CustomerModalFormProps) {
  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ["orders", "customer", customer?.id],
    queryFn: () => (customer?.id ? getOrdersByCustomerId(customer.id) : []),
    enabled: !!customer?.id,
    ...queryClientParams,
  })

  if (!customer) {
    return (
      <div className="w-[75vw] bg-white rounded-md p-4 text-center text-gray-500">
        Không có thông tin khách hàng
      </div>
    )
  }

  const sourceConfig =
    CUSTOMER_SOURCE_CONFIG[customer.source as keyof typeof CUSTOMER_SOURCE_CONFIG]
  const typeConfig = CUSTOMER_TYPE_CONFIG[customer.type as keyof typeof CUSTOMER_TYPE_CONFIG]
  const statusConfig =
    CUSTOMER_STATUS_CONFIG[customer.status as keyof typeof CUSTOMER_STATUS_CONFIG]

  return (
    <div className="w-[75vw] bg-white rounded-md">
      <div className="max-h-[80vh] overflow-y-auto">
        {/* Profile Section - Gộp thông tin liên hệ */}
        <div className="border-b border-line p-4">
          <div className="flex justify-between items-start mb-3">
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-slate-900 mb-1">{customer.name}</h2>
              <p className="text-xs text-slate-500">
                {formatDate(customer.createdAt, "dd/MM/yyyy HH:mm")}
              </p>
            </div>
            <div className="flex gap-1.5">
              <span className="text-xs text-slate-600 px-2 py-0.5 rounded">
                {sourceConfig?.label || customer.source}
              </span>
              <span className="text-xs text-slate-600 px-2 py-0.5 rounded">
                {statusConfig?.label || customer.status}
              </span>
              <span className="text-xs text-slate-600 px-2 py-0.5 rounded">
                {typeConfig?.label || customer.type}
              </span>
            </div>
          </div>

          {/* Contact Info - Gộp vào profile */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            {customer.email && (
              <div className="flex items-center gap-1.5">
                <LuMail size={14} className="text-slate-400" />
                <div>
                  <span className="text-xs text-slate-500">Email: </span>
                  <span className="text-slate-700">{customer.email}</span>
                </div>
              </div>
            )}
            {customer.phones && customer.phones.length > 0 && (
              <div className="flex items-center gap-1.5">
                <LuPhone size={14} className="text-slate-400" />
                <div>
                  <span className="text-xs text-slate-500">Điện thoại: </span>
                  <span className="text-slate-700">{customer.phones[0].formattedNumber}</span>
                </div>
              </div>
            )}
            {customer.psid && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500">PSID: </span>
                <span className="text-xs font-mono text-slate-700">{customer.psid}</span>
              </div>
            )}
            {customer.phones && customer.phones.length > 1 && (
              <div className="text-xs text-slate-500">
                +{customer.phones.length - 1} số khác
              </div>
            )}
          </div>
        </div>

        {/* Orders Section */}
        <div className="p-4 border-b border-line">
          <h3 className="text-sm font-semibold mb-3 text-slate-900">
            Đơn hàng ({orders?.length || 0})
          </h3>
          {ordersLoading ? (
            <div className="text-center py-4 text-xs text-slate-500">Đang tải...</div>
          ) : orders && orders.length > 0 ? (
            <div className="space-y-2">
              {orders.map((order: Order) => {
                const statusConfig =
                  ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
                return (
                  <div
                    key={order.id}
                    className="border border-line rounded p-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="text-sm font-medium text-slate-900">
                          Đơn #{order.orderNumber}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {formatDate(order.createdAt, "dd/MM/yyyy HH:mm")}
                        </div>
                      </div>
                      <div className="flex gap-2 items-center">
                        <span
                          className={clsx(
                            "px-2 py-0.5 rounded text-xs",
                            statusConfig?.color || "bg-gray-100 text-gray-700",
                          )}
                        >
                          {statusConfig?.label || order.orderStatus}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {order.totalAmount.toLocaleString("vi-VN")} ₫
                        </span>
                      </div>
                    </div>
                    {/* Items */}
                    {order.items && order.items.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-line">
                        <div className="space-y-1.5">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-start text-xs">
                              <div className="flex-1">
                                <div className="text-slate-700 font-medium">{item.title}</div>
                                {item.subtitle && (
                                  <div className="text-slate-500 text-[11px]">{item.subtitle}</div>
                                )}
                                <div className="text-slate-500 mt-0.5">
                                  SL: {item.quantity} × {item.price.toLocaleString("vi-VN")} ₫
                                </div>
                              </div>
                              <div className="text-slate-700 font-medium ml-2">
                                {(item.quantity * item.price).toLocaleString("vi-VN")} ₫
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center py-4 text-xs text-slate-500">Chưa có đơn hàng nào</div>
          )}
        </div>

        {/* Addresses */}
        {customer.addresses && customer.addresses.length > 0 && (
          <div className="p-4 border-b border-line">
            <h3 className="text-sm font-semibold mb-3 text-slate-900 flex items-center gap-1.5">
              <LuMapPin size={14} />
              <span>Địa chỉ</span>
            </h3>
            <div className="space-y-2">
              {customer.addresses.map((address, index) => (
                <div
                  key={index}
                  className="text-xs text-slate-700 bg-slate-50 p-2 rounded border border-line"
                >
                  <div className="space-y-0.5">
                    {address.street1 && <div className="font-medium">{address.street1}</div>}
                    {address.street2 && <div>{address.street2}</div>}
                    <div className="text-slate-600">
                      {[address.city, address.state, address.postalCode]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                    {address.country && <div className="text-slate-600">{address.country}</div>}
                    {address.isDefault && (
                      <div className="text-[11px] text-blue-600 font-medium mt-1">
                        Địa chỉ mặc định
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {customer.notes && (
          <div className="p-4 border-b border-line">
            <h3 className="text-sm font-semibold mb-2 text-slate-900 flex items-center gap-1.5">
              <LuFileText size={14} />
              <span>Ghi chú</span>
            </h3>
            <div className="text-xs text-slate-700 bg-slate-50 p-2 rounded border border-line whitespace-pre-wrap">
              {customer.notes}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-line flex justify-end gap-2 p-3 bg-slate-50">
        <Button type="button" variant="secondary" className="px-4 py-1.5 text-sm" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </div>
  )
}
