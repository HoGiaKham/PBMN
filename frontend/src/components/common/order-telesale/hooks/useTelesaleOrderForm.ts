"use client"

import { useTelesalesTasks } from "@/app/(private)/(telesale)/telesale/contexts/TelesalesTasksContext"
import { showErrorToast, showSuccessToast } from "@/components/common/ToastMessage"
import { checkAddressMappings, type ProviderMappingResult } from "@/features/address"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import type { Order } from "@/features/orders"
import { formatCreateOrderDto, formatUpdateOrderDto } from "@/features/orders"
import { createOrUpdateOrder } from "@/features/orders/services/order.service"
import type { TelesalesTask } from "@/features/telesales/types"
import {
  OrderStatus,
  OrderType,
  ShippingMethod,
  ShippingProvider,
} from "@/lib/shared/enums/order.enums"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useWatch } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import type { ProductInFlow } from "../types"
import { canEditOrder } from "../utils/canEditOrder"
import { useOrderCalculation } from "./useOrderCalculation"
import { useOrderForm } from "./useOrderForm"

interface UseTelesaleOrderFormOptions {
  task: TelesalesTask
  order?: Order | null
  availableProducts: ProductInFlow[]
  readOnly?: boolean
  onSuccess?: (order: Order) => void
  onCancel?: () => void
}

/**
 * Hook tổng quản lý toàn bộ logic của TelesaleOrderForm
 * Tự động build initialData từ task và order
 * Quản lý customer lookup, address, shipping config, products
 */
export function useTelesaleOrderForm({
  task,
  order,
  availableProducts,
  readOnly = false,
  onSuccess,
  onCancel,
}: UseTelesaleOrderFormOptions) {
  const { updateTask, integrationConfigs, isLoadingIntegrationConfigs } = useTelesalesTasks()
  const { currentUser } = useAuthStore()
  const [providerMappings, setProviderMappings] = useState<Record<string, ProviderMappingResult>>(
    {},
  )
  const [isCheckingMappings, setIsCheckingMappings] = useState(false)
  const [isOrderConfirmed, setIsOrderConfirmed] = useState(false)
  const submittingRef = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isEditable = readOnly ? false : canEditOrder(order)
  const isEditMode = !!order

  const taskPhoneVariants = useMemo(() => flattenPhoneNumberVariants(task.phones), [task.phones])

  const availablePhones = useMemo(() => {
    const numbers = new Set<string>()
    if (task.phone) numbers.add(task.phone)
    taskPhoneVariants.forEach((p) => numbers.add(p))
    task.customer?.phones?.forEach((p) => {
      if (p.international) numbers.add(p.international)
      else if (p.national) numbers.add(p.national)
    })
    return Array.from(numbers).filter(Boolean)
  }, [task, taskPhoneVariants])

  // Lấy metadata từ task
  const taskMetadata = task.metadata as any
  const providerId = taskMetadata?.providerId
  const channelId = taskMetadata?.channelId
  const conversationId = taskMetadata?.conversationId
  const psid = taskMetadata?.psid

  // Setup form với useOrderForm - tự động build initial data từ task và order
  const orderForm = useOrderForm({
    order,
    task,
    customerId: task.customerId || undefined,
    conversationId,
    sourcePlatformId: psid,
    channelId,
    taskId: task.id,
    orderType: OrderType.PHONE,
    providerId,
    useStructuredAddress: true,
    onSuccess: () => { },
    onError: () => { },
  })

  const { form, setValue, getValues, errors } = orderForm

  // Chỉ watch các field cần cho logic (address mapping, submit) - không watch toàn form
  const provinceId = useWatch({ control: form.control, name: "provinceId" })
  const districtId = useWatch({ control: form.control, name: "districtId" })
  const wardId = useWatch({ control: form.control, name: "wardId" })
  const addressLine = useWatch({ control: form.control, name: "addressLine" })
  const shippingProvider = useWatch({ control: form.control, name: "shippingProvider" })

  // Lưu địa chỉ đã check để tránh check lại không cần thiết
  const checkedAddressRef = useRef<{
    provinceId?: string
    districtId?: string
    wardId?: string
  } | null>(null)

  const orderConfigIdRef = useRef<string | null>(null)
  const loadedShopIdRef = useRef<string | null>(null)

  // Load shipping config khi vào edit mode
  useEffect(() => {
    if (order?.id && isEditMode) {
      const shipment = order.currentShipment || order.lastShipment
      const shippingProvider = shipment?.shippingProvider
      const configId = shipment?.metadata?.configId

      if (shippingProvider) {
        if (shippingProvider === ShippingProvider.INTERNAL) {
          setValue("shippingProvider", ShippingProvider.INTERNAL)
          setValue("shippingConfigId", "")
          orderConfigIdRef.current = null

          const shipmentPick = shipment?.pick
          if (shipmentPick) {
            setValue("pickName", shipmentPick.name || "")
            setValue("pickPhone", shipmentPick.phone || "")
            setValue("pickAddress", shipmentPick.address || "")
            setValue("pickProvinceId", shipmentPick.provinceId || "")
            setValue("pickDistrictId", shipmentPick.districtId || "")
            setValue("pickWardId", shipmentPick.wardId || "")
            setValue("pickProviderProvinceId", shipmentPick.providerProvinceId || "")
            setValue("pickProviderDistrictId", shipmentPick.providerDistrictId || "")
            setValue("pickProviderWardId", shipmentPick.providerWardId || "")
          }
        } else {
          if (isLoadingIntegrationConfigs) return

          const configExists = configId ? integrationConfigs.some((c) => c.id === configId) : false
          if (configExists && configId) {
            setValue("shippingProvider", shippingProvider)
            setValue("shippingConfigId", configId)
            orderConfigIdRef.current = configId

            const metadata = shipment?.metadata
            if (metadata?.shopId) {
              setValue("providerConfig.shopId", metadata.shopId)
            }

            const shipmentPick = shipment?.pick
            if (shipmentPick) {
              setValue("pickName", shipmentPick.name || "")
              setValue("pickPhone", shipmentPick.phone || "")
              setValue("pickAddress", shipmentPick.address || "")
              setValue("pickProvinceId", shipmentPick.provinceId || "")
              setValue("pickDistrictId", shipmentPick.districtId || "")
              setValue("pickWardId", shipmentPick.wardId || "")
              setValue("pickProviderProvinceId", shipmentPick.providerProvinceId || "")
              setValue("pickProviderDistrictId", shipmentPick.providerDistrictId || "")
              setValue("pickProviderWardId", shipmentPick.providerWardId || "")
              if (metadata?.shopId) {
                loadedShopIdRef.current = metadata.shopId
              }
            }
          } else {
            setValue("shippingProvider", shippingProvider)
            setValue("shippingConfigId", "")
            orderConfigIdRef.current = null
          }
        }
      } else if (!shippingProvider && orderConfigIdRef.current) {
        setValue("shippingProvider", undefined as any)
        setValue("shippingConfigId", "")
        orderConfigIdRef.current = null
      }

      const currentAddress = {
        provinceId: order.shippingProvinceId,
        districtId: order.shippingDistrictId,
        wardId: order.shippingWardId,
      }
      const prevAddress = checkedAddressRef.current

      if (
        !prevAddress ||
        prevAddress.provinceId !== currentAddress.provinceId ||
        prevAddress.districtId !== currentAddress.districtId ||
        prevAddress.wardId !== currentAddress.wardId
      ) {
        setProviderMappings({})
      }
    } else if (!order?.id) {
      setValue("shippingProvider", undefined as any)
      setValue("shippingConfigId", "")
      setValue("providerConfig.shopId", "")
      setProviderMappings({})
      checkedAddressRef.current = null
      orderConfigIdRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, integrationConfigs, isLoadingIntegrationConfigs, isEditMode, setValue])

  // Lấy danh sách providers unique từ configs
  const uniqueProviders = useMemo(() => {
    const providers = new Set<string>()
    integrationConfigs.forEach((config) => {
      providers.add(config.provider)
    })
    return Array.from(providers)
  }, [integrationConfigs])

  // Tự động check mappings khi đã chọn đủ province/district/ward
  // Chỉ watch các field cần thiết, không watch toàn form
  useEffect(() => {
    if (provinceId && districtId && wardId && uniqueProviders.length > 0) {
      const currentAddress = {
        provinceId,
        districtId,
        wardId,
      }
      const prevAddress = checkedAddressRef.current

      if (
        !prevAddress ||
        prevAddress.provinceId !== currentAddress.provinceId ||
        prevAddress.districtId !== currentAddress.districtId ||
        prevAddress.wardId !== currentAddress.wardId
      ) {
        const checkMappings = async () => {
          setIsCheckingMappings(true)
          try {
            const result = await checkAddressMappings({
              provinceId: provinceId!,
              districtId: districtId!,
              wardId: wardId!,
              providers: uniqueProviders,
            })
            setProviderMappings(result)
            checkedAddressRef.current = currentAddress

            if (!isEditMode && !shippingProvider) {
              setValue("shippingProvider", ShippingProvider.INTERNAL)
            }
          } catch (error) {
            console.error("Failed to check address mappings:", error)
          } finally {
            setIsCheckingMappings(false)
          }
        }

        checkMappings()
      }
    } else {
      setProviderMappings({})
      checkedAddressRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provinceId, districtId, wardId, uniqueProviders, isEditMode, shippingProvider, setValue])

  // Set isOrderConfirmed khi order status là CONFIRMED
  useEffect(() => {
    if (order?.orderStatus === OrderStatus.CONFIRMED) {
      setIsOrderConfirmed(true)
    } else {
      setIsOrderConfirmed(false)
    }
  }, [order?.orderStatus])

  // Handle submit
  // Sử dụng getValues() để đọc toàn bộ form data khi submit - không trigger re-render
  const handleSubmit = useCallback(async () => {
    if (!isEditable) {
      showErrorToast({
        title: "Không thể chỉnh sửa",
        content: "Đơn hàng này đã được gửi vận chuyển, không thể chỉnh sửa.",
      })
      return
    }

    if (submittingRef.current) return
    submittingRef.current = true
    setIsSubmitting(true)

    try {
      // Đọc toàn bộ form values bằng getValues - chỉ chạy khi submit, không trigger re-render
      const formValues = getValues()
      const shipmentPick = order?.currentShipment?.pick

      // Convert internalNotesText thành internalNotes array khi create (chỉ khi chưa có order)
      const internalNotes =
        !isEditMode && formValues.internalNotesText?.trim()
          ? [
            {
              content: formValues.internalNotesText.trim(),
              createdAt: new Date().toISOString(),
              createdBy: currentUser?.id || "",
              fullName: currentUser?.fullName || undefined,
              username: currentUser?.username || undefined,
            },
          ]
          : undefined

      const formData = {
        name: formValues.name.trim(),
        phone: formValues.phone.trim(),
        email: formValues.email?.trim() || "",
        customerTaxCode: formValues.customerTaxCode || undefined,
        disableGenerateInvoice: formValues.disableGenerateInvoice || false,
        addressLine: formValues.addressLine.trim(),
        provinceId: formValues.provinceId,
        districtId: formValues.districtId,
        wardId: formValues.wardId,
        country: formValues.country.trim() || "VN",
        products: formValues.items,
        discount: formValues.discount,
        shippingFee: formValues.shippingFee,
        paymentMethod: formValues.paymentMethod,
        codAmount: formValues.codAmount,
        paidAmount: formValues.paidAmount,
        customerNote: formValues.customerNote?.trim(),
        internalNotes,
        assignedUserId: formValues.assignedUserId || null,
        isUrgent: formValues.isUrgent || false,
        pickName: formValues.pickName || shipmentPick?.name,
        pickPhone: formValues.pickPhone || shipmentPick?.phone,
        pickAddress: formValues.pickAddress || shipmentPick?.address,
        pickProvinceId: formValues.pickProvinceId || shipmentPick?.provinceId,
        pickDistrictId: formValues.pickDistrictId || shipmentPick?.districtId,
        pickWardId: formValues.pickWardId || shipmentPick?.wardId,
        pickProviderProvinceId: formValues.pickProviderProvinceId || shipmentPick?.providerProvinceId,
        pickProviderDistrictId: formValues.pickProviderDistrictId || shipmentPick?.providerDistrictId,
        pickProviderWardId: formValues.pickProviderWardId || shipmentPick?.providerWardId,
      }

      let shipmentData:
        | {
          shippingProvider: string
          shippingMethod: string
          configId?: string
          shopId?: string
          serviceTypeId?: number
          providerProvinceId?: string
          providerDistrictId?: string
          providerWardId?: string
          shipmentItems: Array<{
            title: string
            quantity: number
            price: number
            weight?: number
            length?: number
            width?: number
            height?: number
            sku?: string
            productId?: string
            orderItemId?: string
          }>
        }
        | undefined

      if (formValues.shippingProvider) {
        if (formValues.shippingProvider === ShippingProvider.INTERNAL) {
          const shipmentItems = formValues.items
            .filter((item: OrderFormSchema["items"][number]) => item.productId && !item.isGift)
            .map((item: OrderFormSchema["items"][number]) => ({
              title: item.title,
              quantity: item.quantity,
              price: item.price,
              weight: item.weight,
              length: item.length,
              width: item.width,
              height: item.height,
              productId: item.productId,
              orderItemId: isEditMode && item.id ? item.id : undefined,
            }))

          if (shipmentItems.length > 0) {
            shipmentData = {
              shippingProvider: formValues.shippingProvider,
              shippingMethod: ShippingMethod.STANDARD,
              providerProvinceId: formValues.provinceId,
              providerDistrictId: formValues.districtId,
              providerWardId: formValues.wardId,
              shipmentItems,
            }
          }
        } else {
          const selectedConfig = formValues.shippingConfigId
            ? integrationConfigs.find((c) => c.id === formValues.shippingConfigId)
            : null

          if (selectedConfig) {
            const provider = selectedConfig.provider
            const mappingResult = providerMappings[provider]

            if (mappingResult?.hasMapping) {
              const providerProvinceId = mappingResult.province?.providerAddressId
              const providerDistrictId = mappingResult.district?.providerAddressId
              const providerWardId = mappingResult.ward?.providerAddressId

              const shipmentItems = formValues.items
                .filter((item: OrderFormSchema["items"][number]) => item.productId && !item.isGift)
                .map((item: OrderFormSchema["items"][number]) => ({
                  title: item.title,
                  quantity: item.quantity,
                  price: item.price,
                  weight: item.weight,
                  length: item.length,
                  width: item.width,
                  height: item.height,
                  productId: item.productId,
                  orderItemId: isEditMode && item.id ? item.id : undefined,
                }))

              if (
                shipmentItems.length > 0 &&
                providerProvinceId &&
                providerDistrictId &&
                providerWardId
              ) {
                shipmentData = {
                  shippingProvider: formValues.shippingProvider,
                  shippingMethod: ShippingMethod.STANDARD,
                  configId: selectedConfig.id,
                  shopId: formValues.providerConfig?.shopId || undefined,
                  providerProvinceId,
                  providerDistrictId,
                  providerWardId,
                  shipmentItems,
                }
              }
            }
          }
        }
      }

      let finalDto: any

      // Get selectedCustomerId từ form values
      const selectedCustomerId = formValues.customerId || task.customerId || undefined

      if (isEditMode && order?.id) {
        const updateDto = formatUpdateOrderDto({
          formData,
          customerId: selectedCustomerId,
          shipmentData,
        })
        finalDto = { ...updateDto, orderId: order.id }
      } else {
        const createDto = formatCreateOrderDto({
          formData,
          conversationId,
          sourcePlatformId: psid,
          customerId: selectedCustomerId,
          channelId,
          taskId: task.id,
          orderType: OrderType.PHONE,
          providerId,
          shipmentData,
        })
        finalDto = createDto
      }

      const result = await createOrUpdateOrder(finalDto)

      showSuccessToast({
        title: isEditMode ? "Cập nhật đơn hàng thành công" : "Tạo đơn hàng thành công",
        content: `Đã ${isEditMode ? "cập nhật" : "tạo"} đơn hàng #${result.orderNumber} cho ${task.customerName || task.phone}`,
      })

      if (!isEditMode) {
        updateTask({
          ...task,
          orderId: result.id,
          order: {
            id: result.id,
            orderNumber: result.orderNumber,
            orderStatus: result.orderStatus,
            items:
              result.items?.map((item) => ({
                id: item.id,
                title: item.title,
                quantity: item.quantity,
                price: item.price,
                total: item.total,
              })) || [],
            internalNotes: result.internalNotes || [],
          },
        })
      }

      onSuccess?.(result)
    } catch (error: any) {
      showErrorToast({
        title: "Không thể lưu đơn hàng",
        content: error.message || "Vui lòng thử lại sau",
      })
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }, [
    getValues,
    isEditMode,
    isEditable,
    order?.id,
    order?.currentShipment?.pick,
    integrationConfigs,
    providerMappings,
    task,
    conversationId,
    psid,
    channelId,
    providerId,
    onSuccess,
    updateTask,
  ])

  // Handle status update
  const handleStatusUpdated = useCallback(
    (updatedOrder: Order) => {
      setIsOrderConfirmed(updatedOrder.orderStatus === OrderStatus.CONFIRMED)
      onSuccess?.(updatedOrder)
    },
    [onSuccess],
  )

  // Sử dụng các field đã watch để check address - chỉ re-render khi address thay đổi
  const hasAddressSelected = !!(provinceId && districtId && wardId && addressLine?.trim())
  const isFormDisabled = isOrderConfirmed || !isEditable
  const isShippingConfigDisabled = isFormDisabled || !hasAddressSelected

  // Calculation hook - chỉ watch những field cần thiết
  const { subtotal, finalShippingFee, totalAmount } = useOrderCalculation({
    control: orderForm.form.control,
  })

  return {
    // Form
    form: orderForm.form,
    errors,
    isSubmitting: isSubmitting,
    isEditMode: isEditMode,

    // Calculations
    totalAmount,
    subtotal,
    finalShippingFee,

    // Customer lookup data
    availablePhones,

    // Shipping
    integrationConfigs,
    isLoadingIntegrationConfigs,
    providerMappings,
    isCheckingMappings,
    hasAddressSelected,
    isShippingConfigDisabled,

    // State
    isFormDisabled,
    isEditable,

    // Handlers
    setValue: orderForm.setValue,
    updateField: orderForm.updateField,
    handleSubmit,
    handleStatusUpdated,
    onCancel,
  }
}
