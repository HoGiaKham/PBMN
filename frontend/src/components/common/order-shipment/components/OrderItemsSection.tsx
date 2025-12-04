"use client"

import { memo, useEffect } from "react"
import { useFormContext, useFieldArray } from "react-hook-form"
import type { OrderShipmentFormData } from "../schemas/order-shipment.schema"

/**
 * Section hiển thị và edit order items trong dạng table
 */
const OrderItemsSection = memo(() => {
  const { control, watch, setValue, formState: { errors } } = useFormContext<OrderShipmentFormData>()
  const { fields } = useFieldArray({
    control,
    name: "items",
  })

  const items = watch("items")

  // Auto-update COD amount khi items thay đổi
  useEffect(() => {
    if (!items || items.length === 0) return

    // Tính tổng tiền từ items
    const totalAmount = items.reduce((sum, item) => {
      const price = Number(item.price) || 0
      const quantity = Number(item.quantity) || 0
      return sum + (price * quantity)
    }, 0)

    // Update COD amount
    const roundedAmount = Math.floor(totalAmount)
    console.log("💰 COD Auto-updated from items:", { items: items.length, totalAmount: roundedAmount })
    setValue("codAmount", roundedAmount, { 
      shouldValidate: false,
      shouldDirty: true,
      shouldTouch: false,
    })
  }, [JSON.stringify(items.map(i => ({ price: i.price, quantity: i.quantity }))), setValue])

  if (fields.length === 0) {
    return (
      <section className="p-4">
        <h6 className="text-sm font-semibold text-slate-900 border-b border-line pb-2 mb-4">
          Sản phẩm trong đơn hàng
        </h6>
        <div className="text-center py-8 text-slate-500">
          Đơn hàng chưa có sản phẩm
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-3 border-b border-line">
      {/* <div className="hidđen  items-center justify-between border-b border-line pb-2">
        <h6 className="text-sm font-semibold text-slate-900">
          Sản phẩm trong đơn hàng
        </h6>
        {hasErrors && (
          <p className="text-xs text-red-600">
            {itemsWithErrors.length} sản phẩm có lỗi - vui lòng kiểm tra các ô viền đỏ
          </p>
        )}
      </div> */}

      {/* Table */}
      <div className="overflow-x-auto p-4">
        <table className="w-full text-sm border border-line">
          <thead>
            <tr className="border-b border-line bg-slate-50">
              <th className="text-left py-1.5 px-2 font-semibold text-slate-700 text-[11px]">
                Sản phẩm
              </th>
              <th className="text-right py-1.5 px-2 font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                Đơn giá
              </th>
              <th className="text-right py-1.5 px-2 font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                SL
              </th>
              <th className="text-right py-1.5 px-2 font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                Nặng (g)
              </th>
              <th className="text-right py-1.5 px-2 font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                Dài
              </th>
              <th className="text-right py-1.5 px-2 font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                Rộng
              </th>
              <th className="text-right py-1.5 px-2 font-semibold text-slate-700 text-[11px] whitespace-nowrap">
                Cao
              </th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => {
              const item = items[index]
              if (!item) return null

              return (
                <tr key={field.id} className="border-b border-line hover:bg-slate-50">
                  {/* Product Name */}
                  <td className="py-1.5 px-2">
                    <input
                      type="text"
                      value={item.title || ""}
                      onChange={(e) => setValue(`items.${index}.title`, e.target.value)}
                      className={`w-full text-xs font-medium text-slate-900 rounded border px-1.5 py-1 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                        errors.items?.[index]?.title ? "border-red-500" : "border-line"
                      }`}
                      placeholder="Tên sản phẩm"
                    />
                  </td>

                  {/* Price */}
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={Math.floor(Number(item.price) || 0)}
                      onChange={(e) => setValue(`items.${index}.price`, Math.floor(Number(e.target.value) || 0))}
                      className={`w-20 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                        errors.items?.[index]?.price ? "border-red-500" : "border-line"
                      }`}
                      placeholder="0"
                    />
                  </td>

                  {/* Quantity */}
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={Math.floor(Number(item.quantity) || 1)}
                      onChange={(e) => setValue(`items.${index}.quantity`, Math.floor(Number(e.target.value) || 1))}
                      className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${errors.items?.[index]?.quantity ? "border-red-500" : "border-line"
                        }`}
                    />
                  </td>

                  {/* Weight */}
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={Math.floor(Number(item.weight) || 100)}
                      onChange={(e) => setValue(`items.${index}.weight`, Math.floor(Number(e.target.value) || 100))}
                      className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${errors.items?.[index]?.weight ? "border-red-500" : "border-line"
                        }`}
                      placeholder="100"
                    />
                  </td>

                  {/* Length */}
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={Math.floor(Number(item.length) || 10)}
                      onChange={(e) => setValue(`items.${index}.length`, Math.floor(Number(e.target.value) || 10))}
                      className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${errors.items?.[index]?.length ? "border-red-500" : "border-line"
                        }`}
                      placeholder="10"
                    />
                  </td>

                  {/* Width */}
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={Math.floor(Number(item.width) || 10)}
                      onChange={(e) => setValue(`items.${index}.width`, Math.floor(Number(e.target.value) || 10))}
                      className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${errors.items?.[index]?.width ? "border-red-500" : "border-line"
                        }`}
                      placeholder="10"
                    />
                  </td>

                  {/* Height */}
                  <td className="py-1.5 px-2 text-right">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={Math.floor(Number(item.height) || 10)}
                      onChange={(e) => setValue(`items.${index}.height`, Math.floor(Number(e.target.value) || 10))}
                      className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${errors.items?.[index]?.height ? "border-red-500" : "border-line"
                        }`}
                      placeholder="10"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
})

OrderItemsSection.displayName = "OrderItemsSection"

export default OrderItemsSection

