"use client"

import { showErrorToast } from "@/components/common/ToastMessage"
import {
  createOrder,
  formatCreateOrderDto,
  formatUpdateOrderDto,
  updateOrder,
  type Order,
} from "@/features/orders"
import { PaymentMethod, ShippingProvider } from "@/lib/shared/enums/order.enums"
import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { orderFormSchema, type OrderFormSchema } from "../schemas/order-form.schema"
import type { OrderFormInitialData, UseOrderFormOptions } from "../types"
import { useLocationData } from "./useLocationData"
import { useOrderItemManagement } from "./useProductManagement"

/**
 * Hook chung để quản lý toàn bộ logic của order form
 * Sử dụng React Hook Form + Zod để quản lý form state và validation
 * Tối ưu rerender và xử lý form chuẩn mực
 */
export function useOrderForm(options: UseOrderFormOptions = {}) {
  const {
    order,
    initialData,
    onSuccess,
    onError,
    customerId: propCustomerId,
    conversationId,
    sourcePlatformId,
    channelId,
    taskId,
    orderType,
    providerId,
    useStructuredAddress = false,
  } = options

  const isEditMode = !!order

  // Build default values từ order hoặc initialData
  const defaultValues = useMemo<OrderFormSchema>(() => {
    if (order) {
      return {
        name: order.customer?.name || "",
        phone: order.customerPhone || order.customer?.phones?.[0]?.national || "",
        email: order.customer?.email || "",
        customerId: order.customerId || null,
        addressLine: order.shippingAddressLine || order.shippingAddress?.address || "",
        provinceId: order.shippingProvinceId || "",
        districtId: order.shippingDistrictId || "",
        wardId: order.shippingWardId || "",
        country: order.shippingCountry || order.shippingAddress?.country || "VN",
        items:
          order.items && Array.isArray(order.items) && order.items.length > 0
            ? order.items.map((item) => ({
                id: item.id,
                productId: item.productId || "",
                title: item.title,
                subtitle: item.subtitle || "",
                quantity: item.quantity,
                price: item.price,
                isGift: item.isGift ?? false,
                // Preserve dimensions from order item
                weight: item.weight ?? undefined,
                length: item.length ?? undefined,
                width: item.width ?? undefined,
                height: item.height ?? undefined,
              }))
            : [],
        discount: order.discount || 0,
        shippingFee: order.shippingFee || 0,
        freeShipping: order.shippingFee === 0,
        paymentMethod: order.paymentMethod || PaymentMethod.COD,
        shippingProvider: (order.currentShipment?.shippingProvider || order.lastShipment?.shippingProvider) as ShippingProvider | undefined,
        shippingConfigId: order.currentShipment?.metadata?.configId || order.lastShipment?.metadata?.configId || "",
        providerConfig: {
          shopId: order.currentShipment?.metadata?.shopId || order.lastShipment?.metadata?.shopId || "",
        },
        pickName: "",
        pickPhone: "",
        pickAddress: "",
        pickProvinceId: "",
        pickDistrictId: "",
        pickWardId: "",
        pickProviderProvinceId: "",
        pickProviderDistrictId: "",
        pickProviderWardId: "",
        notes: order.notes || "",
        customerNote: order.customerNote || "",
      }
    } else if (initialData) {
      return {
        name: initialData.name || "",
        phone: initialData.phone || "",
        email: initialData.email || "",
        customerId: propCustomerId || null,
        addressLine: initialData.addressLine || initialData.address || "",
        provinceId: initialData.provinceId || "",
        districtId: initialData.districtId || "",
        wardId: initialData.wardId || "",
        country: initialData.country || "VN",
        items: initialData.items || [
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
        discount: initialData.discount || 0,
        shippingFee: initialData.shippingFee || 0,
        freeShipping: initialData.freeShipping ?? false,
        paymentMethod: initialData.paymentMethod || PaymentMethod.COD,
        shippingProvider: undefined as ShippingProvider | undefined,
        shippingConfigId: "",
        providerConfig: { shopId: "" },
        pickName: "",
        pickPhone: "",
        pickAddress: "",
        pickProvinceId: "",
        pickDistrictId: "",
        pickWardId: "",
        pickProviderProvinceId: "",
        pickProviderDistrictId: "",
        pickProviderWardId: "",
        notes: initialData.notes || "",
        customerNote: initialData.customerNote || "",
      }
    } else {
      return {
        name: "",
        phone: "",
        email: "",
        customerId: propCustomerId || null,
        addressLine: "",
        provinceId: "",
        districtId: "",
        wardId: "",
        country: "VN",
        items: [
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
        discount: 0,
        shippingFee: 0,
        freeShipping: false,
        paymentMethod: PaymentMethod.COD,
        shippingProvider: undefined as ShippingProvider | undefined,
        shippingConfigId: "",
        providerConfig: { shopId: "" },
        pickName: "",
        pickPhone: "",
        pickAddress: "",
        pickProvinceId: "",
        pickDistrictId: "",
        pickWardId: "",
        pickProviderProvinceId: "",
        pickProviderDistrictId: "",
        pickProviderWardId: "",
        notes: "",
        customerNote: "",
      }
    }
  }, [order, initialData, propCustomerId])

  // React Hook Form setup
  const form = useForm<OrderFormSchema>({
    resolver: zodResolver(orderFormSchema) as any, // Type assertion để tránh conflict giữa Zod inference và React Hook Form
    defaultValues: defaultValues as OrderFormSchema,
    mode: "onChange", // Validate onChange để UX tốt hơn
  })

  const { control, handleSubmit: formHandleSubmit, watch, setValue, reset, formState } = form
  const { errors, isSubmitting } = formState

  // Reset form when order ID changes (after fetching order detail)
  // Only reset when order.id changes to avoid infinite loop
  useEffect(() => {
    if (order?.id) reset(defaultValues)

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, reset])

  // Debug: log validation errors and current values when they change
  useEffect(() => {
    if (Object.keys(errors).length > 0) {
      console.warn("[OrderForm] Validation errors:", errors)
      console.debug("[OrderForm] Current values:", watch())
    }
  }, [errors, watch])

  // Watch form values để tính toán
  const watchedValues = watch()
  const watchedItems = watch("items")
  const watchedProvinceId = watch("provinceId")
  const watchedDistrictId = watch("districtId")
  const watchedFreeShipping = watch("freeShipping")
  const watchedShippingFee = watch("shippingFee")
  const watchedDiscount = watch("discount")

  // Order item management hook
  const { itemFields, addOrderItem, removeOrderItem, updateOrderItem, selectProduct, subtotal } =
    useOrderItemManagement({
      control,
      name: "items",
      items: watchedItems,
    })

  // console.log("[OrderForm] Items state:", {
  //   watchedItems,
  //   itemFieldsCount: itemFields.length,
  //   itemFields
  // })
  // Location data management (provinces, districts, wards)
  const { provinces, districts, wards, isProvincesLoading, isDistrictsLoading, isWardsLoading } =
    useLocationData({
      enabled: useStructuredAddress,
      provinceId: watchedProvinceId,
      districtId: watchedDistrictId,
      onProvinceChange: useCallback(() => {
        setValue("districtId", "")
        setValue("wardId", "")
      }, [setValue]),
      onDistrictChange: useCallback(() => {
        setValue("wardId", "")
      }, [setValue]),
    })

  // Calculations - memoized để tối ưu rerender
  const finalShippingFee = useMemo(() => {
    return watchedFreeShipping ? 0 : watchedShippingFee
  }, [watchedFreeShipping, watchedShippingFee])

  const totalAmount = useMemo(() => {
    return Number(subtotal) - Number(watchedDiscount) + Number(finalShippingFee)
  }, [subtotal, watchedDiscount, finalShippingFee])

  // Handlers
  const handleProvinceChange = useCallback(
    (provinceId: string) => {
      setValue("provinceId", provinceId)
      setValue("districtId", "")
      setValue("wardId", "")
      // useLocationData sẽ tự động clear districts và wards khi provinceId thay đổi
    },
    [setValue],
  )

  const handleDistrictChange = useCallback(
    (districtId: string) => {
      setValue("districtId", districtId)
      setValue("wardId", "")
      // useLocationData sẽ tự động clear wards khi districtId thay đổi
    },
    [setValue],
  )

  const handleWardChange = useCallback(
    (wardId: string) => {
      setValue("wardId", wardId)
    },
    [setValue],
  )

  // Submit handler
  const onSubmit = useCallback(
    async (data: OrderFormSchema) => {
      try {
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
          shippingFee: data.freeShipping ? 0 : data.shippingFee,
          freeShipping: data.freeShipping,
          paymentMethod: data.paymentMethod,
          notes: data.notes?.trim() || "",
          customerNote: data.customerNote?.trim() || "",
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
          freeShipping: newInitialData.freeShipping ?? false,
          paymentMethod: newInitialData.paymentMethod || PaymentMethod.COD,
          notes: newInitialData.notes || "",
          customerNote: newInitialData.customerNote || "",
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
    // Form instance (để components có thể sử dụng register, control, etc.)
    form,

    // Form state
    values: watchedValues,
    errors,
    isSubmitting,
    isEditMode,

    // Address data
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,

    // Calculations
    subtotal,
    finalShippingFee,
    totalAmount,

    // Order item field array
    itemFields,
    // @deprecated Use itemFields instead
    productFields: itemFields,

    // Handlers
    setValue,
    updateField, // Helper để tương thích với API cũ
    addOrderItem,
    // @deprecated Use addOrderItem instead
    addProduct: addOrderItem,
    removeOrderItem,
    // @deprecated Use removeOrderItem instead
    removeProduct: removeOrderItem,
    updateOrderItem,
    // @deprecated Use updateOrderItem instead
    updateProduct: updateOrderItem,
    handleProvinceChange,
    handleDistrictChange,
    handleWardChange,
    selectProduct,
    // @deprecated Use selectProduct instead
    handleSelectProduct: selectProduct,
    handleSubmit: formHandleSubmit(onSubmit),
    resetForm,
  }
}

