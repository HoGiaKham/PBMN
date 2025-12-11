"use client"

import { memo } from "react"
import { LuPlus as Plus, LuTrash2 as Trash } from "react-icons/lu"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import CurrencyInput from "@/components/common/form/CurrencyInput"
import { formatViCurrency } from "@/lib/server"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import type { UseFieldArrayReturn } from "react-hook-form"

interface OrderProductsSectionProps {
  itemFields: UseFieldArrayReturn<OrderFormSchema, "items">["fields"]
  values: OrderFormSchema
  availableProducts: Array<{
    id: string
    name: string
    price?: number
    unit?: string
    category?: { name: string }
  }>
  onAddItem: () => void
  onRemoveItem: (index: number) => void
  onUpdateItem: (index: number, field: keyof OrderFormSchema["items"][0], value: any) => void
  onSelectProduct: (
    index: number,
    product: { id: string; name: string; price?: number; unit?: string } | null,
  ) => void
  disabled?: boolean
}

/**
 * Component hiển thị danh sách sản phẩm trong đơn hàng
 */
export const OrderProductsSection = memo(
  ({
    itemFields,
    values,
    availableProducts,
    onAddItem,
    onRemoveItem,
    onUpdateItem,
    onSelectProduct,
    disabled = false,
  }: OrderProductsSectionProps) => {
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
                    <th className="px-3 py-2 text-left font-semibold min-w-[180px]">Sản phẩm</th>
                    <th className="px-3 py-2 text-left font-semibold w-40">Đơn giá</th>
                    <th className="px-3 py-2 text-left font-semibold w-28">Số lượng</th>
                    <th className="px-3 py-2 text-center font-semibold w-24">Tặng kèm</th>
                    <th className="px-3 py-2 text-right font-semibold w-32">Thành tiền</th>
                    <th className="px-3 py-2 text-center font-semibold w-16">Xóa</th>
                  </tr>
                </thead>
                <tbody>
                  {itemFields.map((field, index) => {
                    const item = values.items[index]
                    return (
                      <tr
                        key={field.id}
                        className="group border-t border-line even:bg-slate-50/40 text-slate-800"
                      >
                        <td className="px-3 py-2">
                          <span className="rounded-full bg-slate-100 text-slate-600 px-2 py-1 text-[0.7rem] font-semibold">
                            {index + 1}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <DefaultSelectDropdown
                            options={availableProducts}
                            value={item.productId || null}
                            allowClear
                            onChange={(opt) => onSelectProduct(index, opt)}
                            getLabel={(opt) => `${opt.name}${opt.unit ? ` - ${opt.unit}` : ""}`}
                            getValue={(opt) => opt.id}
                            placeholder="Chọn sản phẩm"
                            buttonClassName="!py-2 !text-xs !rounded-md"
                            dropdownClassName="!min-w-[280px]"
                            optionTextClassName="text-xs"
                            usePortal={true}
                            disabled={disabled}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <CurrencyInput
                            value={item.price}
                            onChange={(value) => onUpdateItem(index, "price", value)}
                            placeholder="0"
                            disabled={disabled}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              onUpdateItem(index, "quantity", Number(e.target.value))
                            }
                            className="input-normal !py-2 !text-xs"
                            disabled={disabled}
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={item.isGift || false}
                            onChange={(e) => onUpdateItem(index, "isGift", e.target.checked)}
                            className="rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                            title="Hàng tặng kèm - không tính vào tổng đơn hàng"
                            disabled={disabled}
                          />
                        </td>
                        <td className="px-3 py-2 text-right text-[0.85rem] font-semibold text-slate-900">
                          {item.isGift ? (
                            <span className="text-slate-400 line-through">
                              {formatViCurrency(item.quantity * item.price)}
                            </span>
                          ) : (
                            formatViCurrency(item.quantity * item.price)
                          )}
                        </td>
                        <td className="px-3 py-2 flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => onRemoveItem(index)}
                            disabled={disabled}
                            className="inline-flex items-center justify-center p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Xóa sản phẩm"
                          >
                            <Trash size={16} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    )
  },
)

OrderProductsSection.displayName = "OrderProductsSection"
