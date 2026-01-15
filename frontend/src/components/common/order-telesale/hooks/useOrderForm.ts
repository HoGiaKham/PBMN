"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useEffect, useMemo, useRef } from "react"
import { useForm } from "react-hook-form"
import { buildOrderFormDefaultValues } from "../schemas/default-values"
import { orderFormSchema, type OrderFormSchema } from "../schemas/order-form.schema"
import type { UseOrderFormOptions } from "../types"

/**
 * Hook chung để quản lý toàn bộ logic của order form
 * Sử dụng React Hook Form + Zod để quản lý form state và validation
 * Tối ưu rerender và xử lý form chuẩn mực
 */
export function useOrderForm(options: UseOrderFormOptions = {}) {
  const {
    order,
    task,
    customerId: propCustomerId,
  } = options

  // Build default values từ order, task hoặc empty
  const defaultValues = useMemo<OrderFormSchema>(
    () => buildOrderFormDefaultValues(order, task, propCustomerId),
    [order, task, propCustomerId],
  )

  // React Hook Form setup
  const form = useForm<OrderFormSchema>({
    resolver: zodResolver(orderFormSchema) as any, // Type assertion để tránh conflict giữa Zod inference và React Hook Form
    defaultValues: defaultValues as OrderFormSchema,
    mode: "onChange", // Validate onChange để UX tốt hơn
  })

  const { getValues,setValue, reset, formState } = form
  const { errors } = formState

  // Track initialized order/task để tránh reset lại khi không cần thiết
  const initializedOrderIdRef = useRef<string | null>(null)
  const initializedTaskIdRef = useRef<string | null>(null)

  // Reset form khi order hoặc task thay đổi (chỉ reset khi ID thay đổi, không reset khi chỉ propCustomerId thay đổi)
  useEffect(() => {
    const orderId = order?.id || null
    const taskId = task?.id || null

    // Chỉ reset khi order ID hoặc task ID thay đổi
    if (
      orderId !== initializedOrderIdRef.current ||
      (taskId !== initializedTaskIdRef.current && !orderId)
    ) {
      reset(defaultValues)
      initializedOrderIdRef.current = orderId
      initializedTaskIdRef.current = taskId
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, task?.id, reset])

  // Helper để update field (tương thích với API cũ)
  const updateField = useCallback(
    <K extends keyof OrderFormSchema>(field: K, value: OrderFormSchema[K]) => {
      setValue(field, value as any, { shouldValidate: true })
    },
    [setValue],
  )

  return {
    // Form instance
    form,
    errors,

    // Handlers
    setValue,
    getValues,
    updateField,
  }
}
