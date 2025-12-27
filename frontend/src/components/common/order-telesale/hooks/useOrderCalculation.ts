"use client"

import { useMemo } from "react"
import { useWatch } from "react-hook-form"
import type { Control } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"

interface UseOrderCalculationOptions {
  control: Control<OrderFormSchema>
}

/**
 * Hook riêng để tính toán subtotal và totalAmount
 * Chỉ watch những field cần thiết, không watch toàn form
 */
export function useOrderCalculation({ control }: UseOrderCalculationOptions) {
  // Chỉ watch những field cần cho calculation
  const items = useWatch({ control, name: "items", defaultValue: [] })
  const discount = useWatch({ control, name: "discount", defaultValue: 0 })
  const shippingFee = useWatch({ control, name: "shippingFee", defaultValue: 0 })
  const freeShipping = useWatch({ control, name: "freeShipping", defaultValue: false })

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => {
      if (item.isGift) return sum
      return sum + Number(item.quantity) * Number(item.price)
    }, 0)
  }, [items])

  const finalShippingFee = useMemo(() => {
    return freeShipping ? 0 : shippingFee
  }, [freeShipping, shippingFee])

  const totalAmount = useMemo(() => {
    return Number(subtotal) - Number(discount) + Number(finalShippingFee)
  }, [subtotal, discount, finalShippingFee])

  return {
    subtotal,
    finalShippingFee,
    totalAmount,
  }
}

