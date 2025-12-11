"use client"

import { formatCurrency } from "@/lib/server"
import { LuX as X } from "react-icons/lu"
import { memo, useCallback, useMemo, type ReactElement } from "react"
import CurrencyInput from "../../form/CurrencyInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { OrderFormProductItem } from "../types"

interface ProductRowProps {
  index: number
  product: OrderFormProductItem
  canRemove: boolean
  onUpdate: (index: number, field: keyof OrderFormProductItem, value: any) => void
  onRemove: (index: number) => void
  /** Available products list - nếu có thì dùng dropdown, không có thì nhập tay */
  availableProducts?: Array<{
    id: string
    name: string
    price?: number
    unit?: string
    category?: { name: string }
  }>
  /** Callback khi chọn product từ dropdown */
  onSelectProduct?: (index: number, selectedProduct: any | null) => void
}

const ProductRow = memo(
  ({
    index,
    product,
    canRemove,
    onUpdate,
    onRemove,
    availableProducts,
    onSelectProduct,
  }: ProductRowProps): ReactElement => {
    const handleFieldUpdate = useCallback(
      (field: keyof OrderFormProductItem, value: any) => {
        onUpdate(index, field, value)
      },
      [index, onUpdate],
    )

    type AvailableProduct = NonNullable<typeof availableProducts>[number]
    const handleProductSelect = useCallback(
      (selectedProduct: AvailableProduct | null) => {
        if (onSelectProduct) {
          onSelectProduct(index, selectedProduct)
        } else if (selectedProduct) {
          // Fallback: tự động update nếu không có callback
          onUpdate(index, "productId", selectedProduct.id)
          onUpdate(index, "title", selectedProduct.name)
          onUpdate(index, "subtitle", selectedProduct.category?.name || "")
          if (selectedProduct.price) {
            onUpdate(index, "price", selectedProduct.price)
          }
        } else {
          // Clear product
          onUpdate(index, "productId", undefined)
          onUpdate(index, "title", "")
          onUpdate(index, "subtitle", "")
          onUpdate(index, "price", 0)
        }
      },
      [index, onUpdate, onSelectProduct],
    )

    const total = product.quantity * product.price

    // Tạo Map để lookup O(1) thay vì find O(n)
    const productsMap = useMemo(() => {
      if (!availableProducts || availableProducts.length === 0) return null
      const map = new Map<string, (typeof availableProducts)[0]>()
      availableProducts.forEach((p) => map.set(p.id, p))
      return map
    }, [availableProducts])

    const selectedProduct = useMemo(() => {
      if (!product.productId || !productsMap) return null
      return productsMap.get(product.productId) || null
    }, [product.productId, productsMap])

    return (
      <div className="bg-white border border-slate-200 rounded-sm overflow-hidden">
        {/* Header Row */}
        <div className="flex items-center justify-between bg-slate-50 px-3 py-2 border-b border-slate-200">
          <span className="text-xs font-semibold text-slate-700">Sản phẩm #{index + 1}</span>
          {canRemove && (
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="p-1 hover:bg-red-100 rounded transition-colors"
              title="Xóa sản phẩm"
            >
              <X className="w-3.5 h-3.5 text-red-500" />
            </button>
          )}
        </div>

        {/* Table-like Layout */}
        <div className="p-3 space-y-2">
          {/* Row 1: Tên sản phẩm */}
          <div className="grid grid-cols-12 gap-2 items-center">
            <label className="col-span-3 text-xs font-medium text-slate-600">Tên SP:</label>
            {availableProducts && availableProducts.length > 0 ? (
              <div className="col-span-9">
                <DefaultSelectDropdown<(typeof availableProducts)[0]>
                  options={availableProducts}
                  value={selectedProduct}
                  allowClear
                  onChange={handleProductSelect}
                  getLabel={(opt) => `${opt.name}${opt.unit ? ` - ${opt.unit}` : ""}`}
                  getValue={(opt) => opt.id}
                  placeholder="Chọn sản phẩm *"
                  buttonClassName="input-sm !py-2 !text-xs"
                  dropdownClassName="!min-w-[280px]"
                  optionTextClassName="text-xs"
                  usePortal={true}
                />
              </div>
            ) : (
              <input
                type="text"
                value={product.title}
                onChange={(e) => handleFieldUpdate("title", e.target.value)}
                placeholder="Nhập tên sản phẩm *"
                className="col-span-9 input-sm"
                disabled={true}
                title="Vui lòng cung cấp danh sách sản phẩm để chọn"
              />
            )}
          </div>

          {/* Row 2: Số lượng, Giá, Thành tiền */}
          <div className="grid grid-cols-12 gap-2 items-center">
            <label className="col-span-3 text-xs font-medium text-slate-600">SL / Giá:</label>
            <div className="col-span-9 grid grid-cols-3 gap-2">
              <input
                type="number"
                value={product.quantity}
                onChange={(e) => handleFieldUpdate("quantity", Number(e.target.value))}
                placeholder="SL"
                min="1"
                className="input-sm text-center"
              />
              <CurrencyInput
                value={product.price}
                onChange={(val) => handleFieldUpdate("price", val)}
                placeholder="Đơn giá"
                className="input-sm"
              />
              <div className="px-2 py-1.5 text-xs border border-slate-200 rounded-sm bg-blue-50 text-blue-700 font-bold flex items-center justify-end">
                {formatCurrency(total)}
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  },
)

ProductRow.displayName = "ProductRow"

export default ProductRow
