"use client"

import { memo, useState, useCallback } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { formatViCurrency } from "@/lib/server"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { updateOrderItem } from "@/features/orders/services/order.service"
import { showToast } from "@/components/common/ToastMessage"
import { LuLoader, LuSave } from "react-icons/lu"
import { QuantityInputVi, CurrencyInputVi } from "@/components/common/form/NumberInput"
import SingleIconButton from "@/components/common/button/SingleIconButton"

/**
 * Component hiển thị OrderItems với khả năng chỉnh sửa - Sản phẩm trong đơn hàng gốc
 * Component bên trái
 */
const OrderItemsSection = memo(() => {
  const { orderItems, order } = useOrderShipmentContext()
  const queryClient = useQueryClient()
  const [editingItems, setEditingItems] = useState<Record<string, { quantity: number; price: number; discount: number }>>({})

  const updateItemMutation = useMutation({
    mutationFn: (params: { itemId: string; dto: { quantity: number; price: number; discount?: number } }) =>
      updateOrderItem(params.itemId, params.dto),
    onSuccess: () => {
      showToast({ status: "success", title: "Cập nhật sản phẩm thành công" })
      // Invalidate order query để refresh data
      if (order?.id) {
        queryClient.invalidateQueries({ queryKey: ["order", order.id] })
      }
    },
    onError: (error: any) => {
      showToast({ status: "failed", title: error?.message || "Cập nhật sản phẩm thất bại" })
    },
  })

  const handleInputChange = useCallback((itemId: string, field: "quantity" | "price" | "discount", value: number | null) => {
    if (value === null) return // Không update nếu value là null
    
    setEditingItems((prev) => {
      const item = orderItems?.find((i) => i.id === itemId)
      if (!item) return prev

      // Lấy giá trị hiện tại từ editingItems hoặc từ item gốc
      const existingData = prev[itemId]
      const currentData = existingData || {
        quantity: item.quantity,
        price: item.price,
        discount: item.discount ?? 0,
      }

      // Tạo object mới với field được update
      const updatedData = {
        ...currentData,
        [field]: value,
      }

      return {
        ...prev,
        [itemId]: updatedData,
      }
    })
  }, [orderItems])

  const handleSave = async (itemId: string) => {
    const item = orderItems?.find((i) => i.id === itemId)
    if (!item) return

    const editedData = editingItems[itemId]
    if (!editedData) return

    await updateItemMutation.mutateAsync({
      itemId,
      dto: {
        quantity: editedData.quantity,
        price: editedData.price,
        discount: editedData.discount || 0,
      },
    })

    // Clear editing state for this item
    setEditingItems((prev) => {
      const newState = { ...prev }
      delete newState[itemId]
      return newState
    })
  }

  if (!orderItems || orderItems.length === 0) {
    return (
      <section className="border-b border-line p-4">
        <h6 className="text-sm font-semibold text-slate-900 mb-3">Sản phẩm trong đơn hàng</h6>
        <div className="text-center py-8 text-slate-500 text-sm">Đơn hàng chưa có sản phẩm</div>
      </section>
    )
  }

  return (
    <section className="border-b border-line p-4">
      <h6 className="text-sm font-semibold text-slate-900 mb-3">Sản phẩm trong đơn hàng</h6>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border border-line">
          <thead>
            <tr className="border-b border-line bg-slate-50">
              <th className="text-left py-2 px-3 font-semibold text-slate-700 text-xs">Sản phẩm</th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap w-[80px]">
                Số lượng
              </th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">
                Đơn giá
              </th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap w-[80px]">
                Chiết khấu
              </th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">
                Tổng tiền
              </th>
              <th className="text-center py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody>
            {orderItems.map((item) => {
              const editedData = editingItems[item.id]
              const quantity = editedData?.quantity ?? item.quantity
              const price = editedData?.price ?? item.price
              const discount = editedData?.discount ?? item.discount ?? 0
              const total = item.isGift ? 0 : quantity * price - discount
              const hasChanges =
                editedData &&
                (editedData.quantity !== item.quantity ||
                  editedData.price !== item.price ||
                  (editedData.discount || 0) !== (item.discount || 0))
              const isSaving = updateItemMutation.isPending

              return (
                <tr key={item.id} className="border-b border-line hover:bg-slate-50">
                  <td className="py-2 px-3">
                    <div className="text-xs font-medium text-slate-900">
                      {item.subtitle ? `${item.title} - ${item.subtitle}` : item.title}{" "}
                      {item.isGift ? "(Hàng tặng)" : ""}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right w-[80px]">
                    <QuantityInputVi
                      value={quantity}
                      onChange={(value) => handleInputChange(item.id, "quantity", value)}
                      className="w-14 !text-xs text-right"
                      containerClassName="!mb-0"
                    />
                  </td>
                  <td className="py-2 px-3 text-right w-[140px]">
                    <CurrencyInputVi
                      value={price}
                      onChange={(value) => handleInputChange(item.id, "price", value)}
                      className="w-24 !text-xs text-right"
                      containerClassName="!mb-0"
                    />
                  </td>
                  <td className="py-2 px-3 text-right w-[140px]">
                    <CurrencyInputVi
                      value={discount}
                      onChange={(value) => handleInputChange(item.id, "discount", value)}
                      className="w-14 !text-xs text-right"
                      containerClassName="!mb-0"
                    />
                  </td>
                  <td className="py-2 px-3 text-right text-xs font-medium text-slate-900">
                    {formatViCurrency(total)}
                  </td>
                  <td className="py-2 px-3 text-center">
                    <SingleIconButton
                      icon={<LuSave size={14} />}
                      title="Lưu"
                      onClick={() => handleSave(item.id)}
                      // disabled={!hasChanges || isSaving}
                      disabled={true}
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
