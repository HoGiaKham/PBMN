"use client"

import { useCallback, useMemo } from "react"
import { ArrayPath, Control, FieldValues, useFieldArray } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import type { Product } from "../types"

interface UseOrderItemManagementOptions<T extends FieldValues = OrderFormSchema> {
  /** React Hook Form control */
  control: Control<T>
  /** Field name cho items array */
  name: ArrayPath<T>
  /** Current order items values từ form */
  items: OrderFormSchema["items"]
}

/**
 * Hook để quản lý OrderItems trong order form
 * OrderItem là item trong đơn hàng, có thể được tạo từ Product hoặc nhập tay
 * Xử lý add, remove, update order item, chọn Product và tính toán subtotal
 */
export function useOrderItemManagement<T extends FieldValues = OrderFormSchema>({
  control,
  name,
  items,
}: UseOrderItemManagementOptions<T>) {
  // Field array cho order items
  const { fields, append, remove, update } = useFieldArray({
    control,
    name,
  })

  // Add new order item (empty, chưa chọn product)
  const addOrderItem = useCallback(() => {
    append({
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      productId: "",
      title: "",
      subtitle: "",
      quantity: 1,
      price: 0,
      isGift: false,
    } as any)
  }, [append])

  // Remove order item by index
  const removeOrderItem = useCallback(
    (index: number) => {
      if (fields.length > 1) {
        remove(index)
      }
    },
    [fields.length, remove],
  )

  // Update order item field (quantity, price, isGift, etc.)
  const updateOrderItem = useCallback(
    (index: number, field: keyof OrderFormSchema["items"][number], value: any) => {
      const currentItem = items[index]
      if (!currentItem) return

      const updatedItem = { ...currentItem }
      if (field === "quantity") {
        updatedItem.quantity = Number(value) > 0 ? Number(value) : 1
      } else if (field === "price") {
        updatedItem.price = Number(value) >= 0 ? Number(value) : 0
      } else if (field === "isGift") {
        updatedItem.isGift = Boolean(value)
      } else {
        ;(updatedItem as any)[field] = value
      }

      update(index, updatedItem as any)
    },
    [items, update],
  )

  // Handle Product selection - chọn Product và load giá mặc định vào OrderItem
  const selectProduct = useCallback(
    (index: number, product: Product | null) => {
      const currentItem = items[index]
      if (!currentItem) return

      if (!product) {
        // Clear product selection (giữ lại các field khác)
        update(index, {
          ...currentItem,
          productId: "",
          title: "",
          subtitle: "",
          price: 0,
        } as any)
      } else {
        // Chọn Product và load giá mặc định vào OrderItem
        // User có thể edit giá sau đó
        update(index, {
          ...currentItem,
          productId: product.id,
          title: product.name,
          subtitle: product.category?.name ?? "",
          price: product.price ?? currentItem.price, // Load giá từ Product, nhưng có thể edit sau
          // Copy dimensions từ product
          weight: product.weight ?? undefined,
          length: product.length ?? undefined,
          width: product.width ?? undefined,
          height: product.height ?? undefined,
        } as any)
      }
    },
    [items, update],
  )

  // Calculate subtotal (excluding gift items)
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.isGift) return sum
      return sum + Number(item.quantity) * Number(item.price)
    }, 0)
  }, [items])

  return {
    // Field array fields
    itemFields: fields,
    // Handlers
    addOrderItem,
    removeOrderItem,
    updateOrderItem,
    selectProduct,
    // Calculations
    subtotal,
  }
}

/**
 * @deprecated Use useOrderItemManagement instead
 */
export const useProductManagement = useOrderItemManagement

