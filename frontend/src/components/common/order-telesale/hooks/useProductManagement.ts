"use client"

import { useCallback, useMemo } from "react"
import { useFieldArray, useWatch, useFormContext } from "react-hook-form"
import type { Control } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import type { ProductInFlow } from "../types"

interface UseOrderItemManagementOptions {
  /** React Hook Form control - PHẢI truyền từ form instance */
  control: Control<OrderFormSchema>
  /** Field name cho items array - mặc định là "items" */
  name?: "items"
}

/**
 * Hook để quản lý OrderItems trong order form
 * OrderItem là item trong đơn hàng, có thể được tạo từ Product hoặc nhập tay
 * Xử lý add, remove, update order item, chọn Product và tính toán subtotal
 */
export function useOrderItemManagement({
  control,
  name = "items",
}: UseOrderItemManagementOptions) {
  // Lấy setValue và getValues từ form context để update/read form state
  const { setValue, getValues } = useFormContext<OrderFormSchema>()

  // Field array cho order items - sử dụng control được truyền vào
  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  })

  // Add new order item (empty, chưa chọn product)
  const addOrderItem = useCallback(() => {
    append({
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : Date.now().toString(),
      productId: "",
      variantId: "",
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
      // Dùng getValues để đọc giá trị hiện tại, không watch
      const currentItem = getValues(`items.${index}` as any)
      if (!currentItem) return

      let finalValue = value
      if (field === "quantity") {
        finalValue = Number(value) > 0 ? Number(value) : 1
      } else if (field === "price") {
        finalValue = Number(value) >= 0 ? Number(value) : 0
      } else if (field === "isGift") {
        finalValue = Boolean(value)
      }

      setValue(`items.${index}.${field}` as any, finalValue, {
        shouldValidate: true,
        shouldDirty: true,
      })
    },
    [getValues, setValue],
  )

  // Handle Product selection - chọn Product và load giá mặc định vào OrderItem
  const selectProduct = useCallback(
    (index: number, product: ProductInFlow | null) => {
      // Dùng getValues để đọc giá trị hiện tại, không watch
      const currentItem = getValues(`items.${index}` as any)

      if (!product) {
        // Clear product
        if (currentItem) {
          setValue(`items.${index}.productId` as any, "", {
            shouldValidate: true,
            shouldDirty: true,
          })
          setValue(`items.${index}.variantId` as any, "", {
            shouldValidate: true,
            shouldDirty: true,
          })
          setValue(`items.${index}.title` as any, "", {
            shouldValidate: true,
            shouldDirty: true,
          })
          setValue(`items.${index}.subtitle` as any, "", {
            shouldValidate: true,
            shouldDirty: true,
          })
          setValue(`items.${index}.price` as any, 0, {
            shouldValidate: true,
            shouldDirty: true,
          })
        }
        return
      }

      if (!currentItem) return

      // Update product fields bằng setValue
      setValue(`items.${index}.productId` as any, product.productId, {
        shouldValidate: true,
        shouldDirty: true,
      })
      setValue(`items.${index}.variantId` as any, "", {
        shouldValidate: true,
        shouldDirty: true,
      })
      setValue(`items.${index}.title` as any, product.productName || "", {
        shouldValidate: true,
        shouldDirty: true,
      })
      setValue(`items.${index}.subtitle` as any, product.categoryName ?? "", {
        shouldValidate: true,
        shouldDirty: true,
      })
      if (product.price !== undefined && product.price !== null) {
        setValue(`items.${index}.price` as any, product.price, {
          shouldValidate: true,
          shouldDirty: true,
        })
      }
    },
    [getValues, setValue],
  )

  // Handle Variant selection - chọn Variant và load giá từ variant
  const selectVariant = useCallback(
    (index: number, variantId: string | null) => {
      // Dùng getValues để đọc giá trị hiện tại, không watch
      const currentItem = getValues(`items.${index}` as any)
      if (!currentItem) return

      setValue(`items.${index}.variantId` as any, variantId || "", {
        shouldValidate: true,
        shouldDirty: true,
      })
    },
    [getValues, setValue],
  )

  return {
    // Field array fields - cast type để match với interface
    itemFields: fields as any,
    // Handlers
    addOrderItem,
    removeOrderItem,
    updateOrderItem,
    selectProduct,
    selectVariant,
  }
}

