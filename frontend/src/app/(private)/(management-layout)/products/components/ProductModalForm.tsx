"use client"

import Button from "@/components/common/button/Button"
import { Product } from "@/features/products"
import { formatDate } from "@/lib/server"
import clsx from "clsx"

type ProductModalFormProps = {
  product?: Product
  onClose: () => void
}

export default function ProductModalForm({ product, onClose }: ProductModalFormProps) {
  if (!product) {
    return (
      <div className="w-[75vw] bg-white rounded-md p-6 text-center text-gray-500">
        Không có thông tin sản phẩm
      </div>
    )
  }

  return (
    <div className="w-[75vw] bg-white rounded-md">
      <div className="max-h-[80vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-line p-6 bg-slate-50">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{product.name}</h2>
              <p className="text-sm text-slate-600 mt-1">
                {formatDate(product.createdAt, "dd/MM/yyyy HH:mm")}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600">
                {new Intl.NumberFormat("vi-VN", {
                  style: "currency",
                  currency: "VND",
                }).format(product.price)}
              </div>
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="p-6 border-b border-line">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-500">Danh mục:</span>
              <span className="ml-2 font-medium">
                {product.category?.name || "—"}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Số lượng:</span>
              <span className="ml-2 font-medium">{product.quantity}</span>
            </div>
            <div>
              <span className="text-slate-500">Giá:</span>
              <span className="ml-2 font-medium">
                {new Intl.NumberFormat("vi-VN", {
                  style: "currency",
                  currency: "VND",
                }).format(product.price)}
              </span>
            </div>
            {product.taxName && (
              <div>
                <span className="text-slate-500">Tên sản phẩm theo thuế:</span>
                <span className="ml-2 font-medium">{product.taxName}</span>
              </div>
            )}
            {product.unit && (
              <div>
                <span className="text-slate-500">Đơn vị:</span>
                <span className="ml-2 font-medium">{product.unit}</span>
              </div>
            )}
            <div>
              <span className="text-slate-500">Trạng thái:</span>
              <span className="ml-2 font-medium">
                {product.isActive ? "Hoạt động" : "Tạm dừng"}
              </span>
            </div>
          </div>
        </div>

        {/* Metadata */}
        <div className="p-6 text-sm text-slate-500">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span>Ngày tạo:</span>
              <span className="ml-2">{formatDate(product.createdAt, "dd/MM/yyyy HH:mm")}</span>
            </div>
            <div>
              <span>Cập nhật lần cuối:</span>
              <span className="ml-2">{formatDate(product.updatedAt, "dd/MM/yyyy HH:mm")}</span>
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

