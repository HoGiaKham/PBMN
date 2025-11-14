"use client"

import Button from "@/components/common/button/Button"
import { ProductCategory } from "@/features/products"
import { formatDate } from "@/lib/server"
import clsx from "clsx"

type ProductCategoryModalFormProps = {
  productCategory?: ProductCategory
  onClose: () => void
}

export default function ProductCategoryModalForm({
  productCategory,
  onClose,
}: ProductCategoryModalFormProps) {
  if (!productCategory) {
    return (
      <div className="w-[75vw] bg-white rounded-md p-6 text-center text-gray-500">
        Không có thông tin danh mục sản phẩm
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
              <h2 className="text-xl font-bold text-slate-900">{productCategory.name}</h2>
              <p className="text-sm text-slate-600 mt-1">
                {formatDate(productCategory.createdAt, "dd/MM/yyyy HH:mm")}
              </p>
            </div>
          </div>
        </div>

        {/* Description */}
        {productCategory.description && (
          <div className="p-6 border-b border-line">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Mô tả</h3>
            <div className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-line">
              {productCategory.description}
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="p-6 text-sm text-slate-500">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span>Ngày tạo:</span>
              <span className="ml-2">
                {formatDate(productCategory.createdAt, "dd/MM/yyyy HH:mm")}
              </span>
            </div>
            <div>
              <span>Cập nhật lần cuối:</span>
              <span className="ml-2">
                {formatDate(productCategory.updatedAt, "dd/MM/yyyy HH:mm")}
              </span>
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

