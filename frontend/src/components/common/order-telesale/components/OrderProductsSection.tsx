"use client"

import { memo } from "react"
import { LuPlus as Plus } from "react-icons/lu"
import { useWatch } from "react-hook-form"
import type { Control, UseFieldArrayReturn } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { OrderProductRow } from "./OrderProductRow"
import type { ProductInFlow } from "../types"

interface OrderProductsSectionProps {
  control: Control<OrderFormSchema>
  itemFields: UseFieldArrayReturn<OrderFormSchema, "items">["fields"]
  availableProducts: ProductInFlow[]
  onAddItem: () => void
  onRemoveItem: (index: number) => void
  onUpdateItem: (index: number, field: keyof OrderFormSchema["items"][0], value: any) => void
  onSelectProduct: (index: number, product: ProductInFlow | null) => void
  onSelectVariant?: (index: number, variantId: string | null) => void
  disabled?: boolean
}

/**
 * Component hiển thị danh sách sản phẩm trong đơn hàng
 */
export const OrderProductsSection = memo(function OrderProductsSection({
  control,
  itemFields,
  availableProducts,
  onAddItem,
  onRemoveItem,
  onUpdateItem,
  onSelectProduct,
  onSelectVariant,
  disabled = false,
}: OrderProductsSectionProps) {
  return (
    <div className="flex-1 min-h-0 flex flex-col border-b border-line">
      <section className="flex-1 min-h-0 flex flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 shrink-0">
          <div>
            <p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
              Sản phẩm
            </p>
            <h5 className="text-[0.8rem] font-semibold text-slate-900">
              Danh sách sản phẩm trong đơn
            </h5>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAddItem}
              disabled={disabled}
              className="flex items-center gap-1 px-3 py-1.5 text-[0.775rem] font-semibold rounded bg-primary text-white hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Thêm sản phẩm
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border border-line rounded-lg overflow-hidden">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 w-10 text-left font-semibold">#</th>
                  <th className="px-3 py-2 text-left font-semibold min-w-[280px]">Sản phẩm</th>
                  <th className="px-3 py-2 text-left font-semibold w-40">Đơn giá</th>
                  <th className="px-3 py-2 text-left font-semibold w-28">Số lượng</th>
                  <th className="px-3 py-2 text-left font-semibold w-32">Giảm giá</th>
                  <th className="px-3 py-2 text-center font-semibold w-24">Tặng kèm</th>
                  <th className="px-3 py-2 text-right font-semibold w-32">Thành tiền</th>
                  <th className="px-3 py-2 text-center font-semibold w-16">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {itemFields.map((field, index) => {
                  return (
                    <OrderProductRow
                      key={field.id}
                      index={index}
                      availableProducts={availableProducts}
                      onUpdateItem={onUpdateItem}
                      onSelectProduct={onSelectProduct}
                      onSelectVariant={onSelectVariant}
                      onRemoveItem={onRemoveItem}
                      disabled={disabled}
                    />
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
})

OrderProductsSection.displayName = "OrderProductsSection"
