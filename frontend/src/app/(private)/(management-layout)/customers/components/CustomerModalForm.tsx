"use client"

import Button from "@/components/common/button/Button"
import {
  Customer,
  CUSTOMER_SOURCE_CONFIG,
  CUSTOMER_TYPE_CONFIG,
  CUSTOMER_STATUS_CONFIG,
} from "@/features/customers"
import { formatDate } from "@/lib/server"
import clsx from "clsx"

type CustomerModalFormProps = {
  customer?: Customer
  onClose: () => void
  onSuccess: () => void
}

export default function CustomerModalForm({
  customer,
  onClose,
  onSuccess,
}: CustomerModalFormProps) {
  if (!customer) {
    return (
      <div className="w-[75vw] bg-white rounded-md p-6 text-center text-gray-500">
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
        {/* Header */}
        <div className="border-b border-line p-6 bg-slate-50">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{customer.name}</h2>
              <p className="text-sm text-slate-600 mt-1">
                {formatDate(customer.createdAt, "dd/MM/yyyy HH:mm")}
              </p>
            </div>
            <div className="text-right flex gap-2">
              <span
                className={clsx(
                  "inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium",
                  sourceConfig?.color || "bg-gray-100 text-gray-700",
                )}
              >
                {sourceConfig?.icon && <span>{sourceConfig.icon}</span>}
                <span>{sourceConfig?.label || customer.source}</span>
              </span>
              <span
                className={clsx(
                  "inline-flex items-center px-3 py-1 rounded-full text-sm font-medium",
                  statusConfig?.color || "text-gray-600",
                )}
              >
                {statusConfig?.label || customer.status}
              </span>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-500">Loại khách hàng:</span>
              <span className={clsx("ml-2 font-medium", typeConfig?.color || "text-gray-600")}>
                {typeConfig?.label || customer.type}
              </span>
            </div>
            {customer.email && (
              <div>
                <span className="text-slate-500">Email:</span>
                <span className="ml-2 font-medium">{customer.email}</span>
              </div>
            )}
            {customer.psid && (
              <div>
                <span className="text-slate-500">Facebook PSID:</span>
                <span className="ml-2 font-medium font-mono text-xs">{customer.psid}</span>
              </div>
            )}
            {customer.zaloId && (
              <div>
                <span className="text-slate-500">Zalo ID:</span>
                <span className="ml-2 font-medium font-mono text-xs">{customer.zaloId}</span>
              </div>
            )}
          </div>
        </div>

        {/* Phones */}
        {customer.phones && customer.phones.length > 0 && (
          <div className="p-6 border-b border-line">
            <h3 className="text-lg font-semibold mb-4">Số điện thoại</h3>
            <div className="space-y-2">
              {customer.phones.map((phone, index) => (
                <div
                  key={index}
                  className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-line"
                >
                  {phone}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Addresses */}
        {customer.addresses && customer.addresses.length > 0 && (
          <div className="p-6 border-b border-line">
            <h3 className="text-lg font-semibold mb-4">Địa chỉ</h3>
            <div className="space-y-4">
              {customer.addresses.map((address, index) => (
                <div
                  key={index}
                  className="text-sm text-slate-700 bg-slate-50 p-4 rounded border border-line"
                >
                  <div className="space-y-1">
                    {address.street1 && <div>{address.street1}</div>}
                    {address.street2 && <div>{address.street2}</div>}
                    <div>
                      {[address.city, address.state, address.postalCode].filter(Boolean).join(", ")}
                    </div>
                    {address.country && <div>{address.country}</div>}
                    {address.isDefault && (
                      <div className="text-xs text-blue-600 font-medium mt-2">Địa chỉ mặc định</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notes */}
        {customer.notes && (
          <div className="p-6 border-b border-line">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Ghi chú</h3>
            <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-line">
              {customer.notes}
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="p-6 text-sm text-slate-500">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span>Ngày tạo:</span>
              <span className="ml-2">{formatDate(customer.createdAt, "dd/MM/yyyy HH:mm")}</span>
            </div>
            <div>
              <span>Cập nhật lần cuối:</span>
              <span className="ml-2">{formatDate(customer.updatedAt, "dd/MM/yyyy HH:mm")}</span>
            </div>
          </div>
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
