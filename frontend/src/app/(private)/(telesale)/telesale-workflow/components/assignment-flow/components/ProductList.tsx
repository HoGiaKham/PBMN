"use client"

import { FiLoader, FiSearch } from "react-icons/fi"
import { Product } from "@/features/products/types/product.types"

type ProductListProps = {
  products: Product[]
  selectedProductIds: string[]
  onToggle: (product: Product) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  search: string
  onSearchChange: (value: string) => void
  loading?: boolean
}

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(price)
}

export default function ProductList({
  products,
  selectedProductIds,
  onToggle,
  onSelectAll,
  onDeselectAll,
  search,
  onSearchChange,
  loading,
}: ProductListProps) {
  const allSelected = products.length > 0 && selectedProductIds.length === products.length
  const someSelected = selectedProductIds.length > 0 && selectedProductIds.length < products.length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-600">Chọn sản phẩm</label>
        <div className="flex items-center gap-1">
          {products.length > 0 && (
            <>
              {!allSelected && (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Chọn tất cả
                </button>
              )}
              {(allSelected || someSelected) && (
                <button
                  type="button"
                  onClick={onDeselectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tên sản phẩm..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none"
        />
      </div>
      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải...
          </div>
        ) : products.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy sản phẩm nào" : "Chưa có sản phẩm nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {products.map((product) => {
              const isSelected = selectedProductIds.includes(product.id)
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => onToggle(product)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${
                    isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {product.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {product.price !== undefined && (
                        <p className="text-xs text-slate-600 font-medium">
                          {formatPrice(product.price)}
                        </p>
                      )}
                      {product.category && (
                        <>
                          <span className="text-xs text-slate-400">•</span>
                          <p className="text-xs text-slate-500 truncate">
                            {product.category.name}
                          </p>
                        </>
                      )}
                      {product.unit && (
                        <>
                          <span className="text-xs text-slate-400">•</span>
                          <p className="text-xs text-slate-500">{product.unit}</p>
                        </>
                      )}
                    </div>
                    {product.taxName && (
                      <p className="text-xs text-slate-400 mt-0.5 truncate">
                        Thuế: {product.taxName}
                      </p>
                    )}
                  </div>
                  {isSelected && (
                    <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

