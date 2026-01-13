"use client"

import { showErrorToast } from "@/components/common/ToastMessage"
import {
  createOrder,
  formatCreateOrderDto,
  formatUpdateOrderDto,
  updateOrder,
  type Order,
} from "@/features/orders"
import { PaymentMethod } from "@/lib/shared/enums/order.enums"
import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useEffect, useMemo, useRef } from "react"
import { useForm } from "react-hook-form"
import { orderFormSchema, type OrderFormSchema } from "../schemas/order-form.schema"
import { buildOrderFormDefaultValues } from "../schemas/default-values"
import type { OrderFormInitialData, UseOrderFormOptions } from "../types"

/**
 * Hook chung để quản lý toàn bộ logic của order form
 * Sử dụng React Hook Form + Zod để quản lý form state và validation
 * Tối ưu rerender và xử lý form chuẩn mực
 */
export function useOrderForm(options: UseOrderFormOptions = {}) {
  const {
    order,
    task,
    onSuccess,
    onError,
    customerId: propCustomerId,
    conversationId,
    sourcePlatformId,
    channelId,
    taskId,
    orderType,
    providerId,
  } = options

  const isEditMode = !!order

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

  const { handleSubmit: formHandleSubmit, setValue, reset, formState } = form
  const { errors, isSubmitting } = formState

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

  // Submit handler
  const onSubmit = useCallback(
    async (data: OrderFormSchema) => {
      try {
        // Convert internalNotesText thành internalNotes array khi create
        const internalNotes =
          !isEditMode && data.internalNotesText?.trim()
            ? [
                {
                  content: data.internalNotesText.trim(),
                  createdAt: new Date().toISOString(),
                  createdBy: "", // Will be set by backend
                  fullName: undefined,
                  username: undefined,
                },
              ]
            : undefined

        const formData = {
          name: data.name.trim(),
          phone: data.phone.trim(),
          email: data.email?.trim() || "",
          addressLine: data.addressLine.trim(),
          provinceId: data.provinceId,
          districtId: data.districtId,
          wardId: data.wardId,
          country: data.country.trim() || "VN",
          products: data.items, // Map items to products for DTO compatibility
          discount: data.discount,
          shippingFee: data.shippingFee,
          paymentMethod: data.paymentMethod,
          customerNote: data.customerNote?.trim() || "",
          internalNotes,
          isUrgent: data.isUrgent || false,
        }

        let result: Order

        if (isEditMode && order) {
          const dto = formatUpdateOrderDto({
            formData: {
              ...formData,
            },
            customerId: data.customerId || order.customerId || undefined,
          })

          result = await updateOrder(order.id, dto)
        } else {
          const dto = formatCreateOrderDto({
            formData: {
              ...formData,
            },
            conversationId,
            sourcePlatformId,
            customerId: data.customerId || propCustomerId || undefined,
            channelId,
            taskId,
            orderType: orderType as any,
            providerId,
          })

          result = await createOrder(dto)
        }

        onSuccess?.(result)
      } catch (error: any) {
        const errorMessage = error?.message || "Đã xảy ra lỗi khi lưu đơn hàng"
        showErrorToast({
          title: "Lỗi",
          content: errorMessage,
        })
        onError?.(error)
      }
    },
    [
      isEditMode,
      order,
      propCustomerId,
      conversationId,
      sourcePlatformId,
      channelId,
      taskId,
      orderType,
      providerId,
      onSuccess,
      onError,
    ],
  )

  // Reset form
  const resetForm = useCallback(
    (newInitialData?: OrderFormInitialData) => {
      if (newInitialData) {
        reset({
          name: newInitialData.name || "",
          phone: newInitialData.phone || "",
          email: newInitialData.email || "",
          customerId: propCustomerId || null,
          addressLine: newInitialData.addressLine || newInitialData.address || "",
          provinceId: newInitialData.provinceId || "",
          districtId: newInitialData.districtId || "",
          wardId: newInitialData.wardId || "",
          country: newInitialData.country || "VN",
          items: newInitialData.items || [
            {
              id: Date.now().toString(),
              productId: "",
              title: "",
              subtitle: "",
              quantity: 1,
              price: 0,
              isGift: false,
            },
          ],
          discount: newInitialData.discount || 0,
          shippingFee: newInitialData.shippingFee || 0,
          paymentMethod: newInitialData.paymentMethod || PaymentMethod.COD,
          customerNote: newInitialData.customerNote || "",
          internalNotesText: "",
        })
      } else {
        reset(defaultValues)
      }
    },
    [propCustomerId, reset, defaultValues],
  )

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

    // Form state (KHÔNG return values để tránh re-render toàn form)
    errors,
    isSubmitting,
    isEditMode,

    // Handlers
    setValue,
    updateField,
    handleSubmit: formHandleSubmit(onSubmit),
    resetForm,
  }
}
