"use client"

import React, { memo, useCallback } from "react"
import type { Product } from "@/features/products/types/product.types"
import Button from "@/components/common/button/Button"
import { formatDate } from "@/lib/server"
import { LuPencilLine as PencilLine } from "react-icons/lu"

interface ProductViewModeProps {
  product: Product
  onEdit: () => void
  onClose: () => void
}

const ProductViewMode = memo(function ProductViewMode({
  product,
  onEdit,
  onClose,
}: ProductViewModeProps) {
  const handleEdit = useCallback(() => {
    onEdit()
  }, [onEdit])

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
              <span className="ml-2 font-medium">{product.category?.name || "-"}</span>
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

        {/* Dimensions Section */}
        {(product.weight || product.length || product.width || product.height) && (
          <div className="p-6 border-b border-line">
            <h5 className="text-sm font-semibold text-slate-700 mb-3">
              Kích thước và khối lượng
            </h5>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {product.weight && (
                <div>
                  <span className="text-slate-500">Khối lượng:</span>
                  <span className="ml-2 font-medium">{product.weight} g</span>
                </div>
              )}
              {product.length && (
                <div>
                  <span className="text-slate-500">Chiều dài:</span>
                  <span className="ml-2 font-medium">{product.length} cm</span>
                </div>
              )}
              {product.width && (
                <div>
                  <span className="text-slate-500">Chiều rộng:</span>
                  <span className="ml-2 font-medium">{product.width} cm</span>
                </div>
              )}
              {product.height && (
                <div>
                  <span className="text-slate-500">Chiều cao:</span>
                  <span className="ml-2 font-medium">{product.height} cm</span>
                </div>
              )}
            </div>
          </div>
        )}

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
      <div className="border-t border-line flex justify-between items-center p-4 bg-slate-50">
        <Button
          type="button"
          variant="primary"
          className="px-4 flex items-center gap-2"
          onClick={handleEdit}
        >
          <PencilLine size={16} />
          Chỉnh sửa
        </Button>
        <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </div>
  )
})

export default ProductViewMode

