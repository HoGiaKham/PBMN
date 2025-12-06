"use client"

import { memo, useCallback, useEffect } from "react"
import { useFormContext, useFieldArray } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { LuPlus, LuTrash2, LuCopy } from "react-icons/lu"
import { formatViCurrency } from "@/lib/server"

/**
 * Component quản lý OrderShipmentItems - Có thể edit/add/remove/duplicate
 * Component bên phải
 */
const OrderShipmentItemsSection = memo(() => {
  const { control, watch, setValue, formState: { errors } } = useFormContext<OrderShipmentFormData>()
  const { orderItems } = useOrderShipmentContext()
  
  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  })

  const items = watch("items")

  // Auto-update COD amount khi shipment items thay đổi
  useEffect(() => {
    if (!items || items.length === 0) return

    // Tính tổng tiền từ shipment items
    const totalAmount = items.reduce((sum, item) => {
      const price = Number(item.price) || 0
      const quantity = Number(item.quantity) || 0
      return sum + (price * quantity)
    }, 0)

    // Update COD amount
    const roundedAmount = Math.floor(totalAmount)
    setValue("codAmount", roundedAmount, { 
      shouldValidate: false,
      shouldDirty: true,
      shouldTouch: false,
    })
  }, [items, setValue])

  // Tạo shipment item mới từ order item
  const duplicateFromOrderItem = useCallback((orderItem: typeof orderItems[0]) => {
    const newItem = {
      id: `${Date.now()}-${Math.random()}`,
      title: orderItem.title,
      sku: orderItem.sku || "",
      quantity: 1, // Mặc định 1, user có thể chỉnh
      price: orderItem.price,
      weight: orderItem.weight || 100,
      length: orderItem.length || 10,
      width: orderItem.width || 10,
      height: orderItem.height || 10,
      orderItemId: orderItem.id, // Link đến order item gốc
    }
    append(newItem)
  }, [append, orderItems])

  // Tạo shipment item mới (trống)
  const addNewItem = useCallback(() => {
    const newItem = {
      id: `${Date.now()}-${Math.random()}`,
      title: "",
      sku: "",
      quantity: 1,
      price: 0,
      weight: 100,
      length: 10,
      width: 10,
      height: 10,
    }
    append(newItem)
  }, [append])

  // Duplicate một shipment item
  const duplicateItem = useCallback((index: number) => {
    const item = items[index]
    if (!item) return
    
    const newItem = {
      ...item,
      id: `${Date.now()}-${Math.random()}`,
      quantity: 1, // Reset quantity khi duplicate
    }
    append(newItem)
  }, [items, append])

  if (fields.length === 0) {
    return (
      <section className="border-b border-line p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h6 className="text-sm font-semibold text-slate-900">
              Kiện hàng trong vận đơn
            </h6>
            <button
              type="button"
              onClick={addNewItem}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary border border-primary rounded hover:bg-primary/5"
            >
              <LuPlus size={14} />
              Thêm kiện hàng
            </button>
          </div>
          <div className="text-center py-8 text-slate-500 text-sm border border-dashed border-line rounded">
            <p className="mb-3">Chưa có kiện hàng nào</p>
            {orderItems && orderItems.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs text-slate-400 mb-2">Hoặc tạo từ sản phẩm đơn hàng:</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {orderItems.map((orderItem) => (
                    <button
                      key={orderItem.id}
                      type="button"
                      onClick={() => duplicateFromOrderItem(orderItem)}
                      className="px-2 py-1 text-xs border border-line rounded hover:bg-slate-50"
                    >
                      <LuCopy size={12} className="inline mr-1" />
                      {orderItem.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="border-b border-line p-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h6 className="text-sm font-semibold text-slate-900">
            Kiện hàng trong vận đơn ({fields.length})
          </h6>
          <button
            type="button"
            onClick={addNewItem}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary border border-primary rounded hover:bg-primary/5"
          >
            <LuPlus size={14} />
            Thêm kiện hàng
          </button>
        </div>

        <div className="overflow-x-auto">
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
                <th className="text-center py-1.5 px-2 font-semibold text-slate-700 text-[11px] w-[100px]">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => {
                const item = items[index]
                if (!item) return null

                const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 0)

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
                      {item.orderItemId && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Từ đơn hàng
                        </div>
                      )}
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
                        className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                          errors.items?.[index]?.quantity ? "border-red-500" : "border-line"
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
                        className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                          errors.items?.[index]?.weight ? "border-red-500" : "border-line"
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
                        className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                          errors.items?.[index]?.length ? "border-red-500" : "border-line"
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
                        className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                          errors.items?.[index]?.width ? "border-red-500" : "border-line"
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
                        className={`w-16 text-right rounded border px-1.5 py-1 text-xs outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${
                          errors.items?.[index]?.height ? "border-red-500" : "border-line"
                        }`}
                        placeholder="10"
                      />
                    </td>

                    {/* Actions */}
                    <td className="py-1.5 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateItem(index)}
                          className="p-1 text-slate-600 hover:text-primary hover:bg-primary/5 rounded"
                          title="Nhân đôi"
                        >
                          <LuCopy size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(index)}
                          className="p-1 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded"
                          title="Xóa"
                        >
                          <LuTrash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-line">
                <td colSpan={2} className="py-2 px-3 text-right text-xs font-semibold text-slate-700">
                  Tổng:
                </td>
                <td className="py-2 px-3 text-right text-xs font-semibold text-slate-900">
                  {items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)}
                </td>
                <td colSpan={4}></td>
                <td className="py-2 px-3 text-right text-xs font-semibold text-slate-900">
                  {formatViCurrency(
                    items.reduce((sum, item) => {
                      const price = Number(item.price) || 0
                      const quantity = Number(item.quantity) || 0
                      return sum + (price * quantity)
                    }, 0)
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  )
})

OrderShipmentItemsSection.displayName = "OrderShipmentItemsSection"

export default OrderShipmentItemsSection

