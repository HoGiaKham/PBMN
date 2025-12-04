"use client"

import { useMemo, useEffect, useState, useCallback } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { orderShipmentSchema, type OrderShipmentFormData } from "../schemas/order-shipment.schema"
import { useAddressMapping } from "./useAddressMapping"
import { useFeeCalculation } from "./useFeeCalculation"
import { createShipment, updateShipment, cancelShipment } from "@/features/orders"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { showToast } from "@/components/common/ToastMessage"
import type { Order, IntegrationConfig } from "../types"

/**
 * Main hook tổng hợp tất cả logic cho Order Shipment Form
 */
export function useOrderShipmentForm(
  order: Order | null,
  configs: IntegrationConfig[],
  onSubmitCallback: () => Promise<void>,
) {
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // React Hook Form
  const form = useForm<OrderShipmentFormData>({
    resolver: zodResolver(orderShipmentSchema) as any,
    defaultValues: {
      configId: "",
      codAmount: 0,
      codFailedAmount: 50000,
      items: [],
      customer: {
        name: "",
        phone: "",
        address: "",
        provinceId: "",
        districtId: "",
        wardId: "",
        hamlet: "",
      },
      pick: {
        name: "",
        address: "",
        province: "",
        district: "",
        ward: "",
        phone: "",
      },
      providerConfig: {
        shopId: "",
        serviceTypeId: 2,
      },
      note: "",
    },
  })

  const { watch, setValue, reset } = form
  const configId = watch("configId")

  // Selected config
  const selectedConfig = useMemo(
    () => configs.find((c) => c.id === configId) || null,
    [configs, configId],
  )

  // Auto-select config đầu tiên (chỉ khi create mode)
  useEffect(() => {
    // Nếu update mode, config đã được set từ shipment, không auto-select
    const isUpdate = !!order?.currentShipment
    if (!isUpdate && configs.length > 0 && !configId) {
      setValue("configId", configs[0].id)
    }
  }, [configs, configId, setValue, order])

  // Order address IDs
  const orderProvinceId = order?.shippingProvinceId || null
  const orderDistrictId = order?.shippingDistrictId || null
  const orderWardId = order?.shippingWardId || null

  // Callback để auto-select address sau khi mapping load - Set cả internalId và providerAddressId
  const handleAutoSelectAddress = useCallback((
    field: "provinceId" | "districtId" | "wardId", 
    internalId: string, 
    providerAddressId: string
  ) => {
    setValue(`customer.${field}`, internalId)
    setValue(`customer.provider${field.charAt(0).toUpperCase() + field.slice(1)}` as any, providerAddressId)
  }, [setValue])

  // Address mapping hook
  const {
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
  } = useAddressMapping({
    provider: selectedConfig?.provider || null,
    orderProvinceId,
    orderDistrictId,
    orderWardId,
    onAutoSelect: handleAutoSelectAddress,
  })

  // Fee calculation hook
  const { calculatingFee, feeResult, calculateFee, resetFeeResult } = useFeeCalculation()

  // Initialize form values từ order
  useEffect(() => {
    if (!order) return

    // Nếu có shipment, lấy config từ shipment metadata
    const configIdFromShipment = order.currentShipment?.metadata?.configId || ""
    const shopIdFromShipment = order.currentShipment?.metadata?.shopId || ""
    const serviceTypeIdFromShipment = order.currentShipment?.metadata?.serviceTypeId || 2

    reset({
      configId: configIdFromShipment,
      codAmount: Math.floor(order.totalAmount || 0),
      codFailedAmount: 50000,
      items: (order.items || []).map((item) => ({
        id: item.id,
        title: String(item.title || ""),
        sku: String(item.sku || ""),
        quantity: Math.floor(Number(item.quantity) || 1),
        price: Math.floor(Number(item.price) || 0),
        weight: Math.floor(Number(item.weight) || 100),
        length: Math.floor(Number(item.length) || 10),
        width: Math.floor(Number(item.width) || 10),
        height: Math.floor(Number(item.height) || 10),
      })),
      customer: {
        name: order.customer?.name || "",
        phone: order.customerPhone || "",
        address: order.shippingAddressLine || "",
        provinceId: order.shippingProvinceId || "",
        districtId: order.shippingDistrictId || "",
        wardId: order.shippingWardId || "",
        hamlet: "",
        providerProvinceId: "",
        providerDistrictId: "",
        providerWardId: "",
      },
      pick: {
        name: "",
        address: "",
        province: "",
        district: "",
        ward: "",
        phone: "",
      },
      providerConfig: {
        shopId: shopIdFromShipment,
        serviceTypeId: serviceTypeIdFromShipment,
      },
      note: order.customerNote || order.notes || "",
    })
  }, [order, reset])


  /**
   * Handle calculate fee
   */
  const handleCalculateFee = async () => {
    if (!order || !selectedConfig) return

    const formData = form.getValues()

    if (formData.items.length === 0) {
      return { success: false, error: "Vui lòng thêm ít nhất một sản phẩm" }
    }

    if (!formData.customer.provinceId || !formData.customer.districtId || !formData.customer.wardId) {
      return { success: false, error: "Vui lòng chọn đầy đủ địa chỉ" }
    }

    return await calculateFee(
      order,
      selectedConfig,
      formData.items,
      formData.customer.provinceId,
      formData.customer.districtId,
      formData.customer.wardId,
    )
  }

  /**
   * Validate provider-specific config
   */
  const validateProviderConfig = (data: OrderShipmentFormData): string | null => {
    if (!selectedConfig) return "Vui lòng chọn cấu hình vận chuyển"

    // GHN requires shopId
    if (selectedConfig.provider === IntegrationProvider.GHN) {
      if (!data.providerConfig?.shopId) {
        return "Vui lòng chọn shop GHN"
      }
    }

    return null
  }

  /**
   * Handle cancel shipment
   */
  const handleCancelShipment = async () => {
    if (!order?.currentShipment) {
      console.error("No shipment to cancel")
      return
    }

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn hủy vận đơn ${order.currentShipment.trackingNumber}?`
    )

    if (!confirmed) return

    setCancelling(true)
    try {
      await cancelShipment({
        orderId: order.id,
        orderShipmentId: order.currentShipment.id,
      })

      showToast({
        status: "success",
        title: "Hủy vận đơn thành công",
        content: `Vận đơn ${order.currentShipment.trackingNumber} đã được hủy.`,
      })

      // Call callback for parent to handle success (refetch, close modal, etc)
      await onSubmitCallback()
    } catch (error: any) {
      console.error("=== CANCEL ERROR ===", error)
      showToast({
        status: "failed",
        title: "Hủy vận đơn thất bại",
        content: error.message || "Đã có lỗi xảy ra",
      })
    } finally {
      setCancelling(false)
    }
  }

  /**
   * Handle submit - Call API directly
   */
  const handleFormSubmit = async (data: OrderShipmentFormData) => {
    console.log("=== SUBMIT DATA ===", {
      order: order?.id,
      config: selectedConfig?.name,
      formData: data,
      items: data.items,
    })

    if (!order || !selectedConfig) {
      console.error("Missing order or config")
      return
    }

    // Validate provider config
    const validationError = validateProviderConfig(data)
    if (validationError) {
      console.error("Provider config validation failed:", validationError)
      throw new Error(validationError)
    }

    setSubmitting(true)
    try {
      // Build provider metadata
      const providerMetadata: Record<string, any> = {}

      // Get token from config (required for all providers)
      if (selectedConfig.config?.token) {
        providerMetadata.token = selectedConfig.config.token
      }

      // Add provider-specific fields from config
      if (selectedConfig.config?.partnerCode) {
        providerMetadata.partnerCode = selectedConfig.config.partnerCode
      }

      // Add provider-specific config from form
      if (data.providerConfig?.shopId) {
        providerMetadata.shopId = data.providerConfig.shopId
      }
      if (data.providerConfig?.serviceTypeId) {
        providerMetadata.serviceTypeId = data.providerConfig.serviceTypeId
      }

      // Build API DTO - trực tiếp từ form data, không cần build lại
      const dto = {
        orderId: order.id,
        provider: selectedConfig.provider,
        configId: data.configId,
        codAmount: data.codAmount,
        codFailedAmount: data.codFailedAmount,
        items: data.items.map(item => ({
          ...(item.id ? { id: item.id } : {}),
          title: item.title,
          quantity: item.quantity,
          price: item.price,
          total: item.price * item.quantity,
          weight: item.weight,
          length: item.length,
          width: item.width,
          height: item.height,
          sku: item.sku,
        })),
        customer: data.customer,
        pick: data.pick,
        note: data.note,
        providerMetadata: Object.keys(providerMetadata).length > 0 ? providerMetadata : undefined,
      }

      // Check if this is update or create
      const isUpdate = !!order.currentShipment

      // Call appropriate API
      console.log("=== CALLING API ===", { isUpdate, dto })

      if (isUpdate && order.currentShipment) {
        // Update shipment
        const updateDto = {
          shipmentId: order.currentShipment.id,
          ...dto,
        }
        const result = await updateShipment(updateDto)
        console.log("=== UPDATE SUCCESS ===", result)

        showToast({
          status: "success",
          title: "Cập nhật vận đơn thành công",
          content: `Đơn #${order.orderNumber} đã được cập nhật.`,
        })
      } else {
        // Create new shipment
        const result = await createShipment(dto)
        console.log("=== CREATE SUCCESS ===", result)

        showToast({
          status: "success",
          title: "Tạo vận đơn thành công",
          content: `Đơn #${order.orderNumber} đã được tạo vận đơn.`,
        })
      }

      // Call callback for parent to handle success (refetch, close modal, etc)
      await onSubmitCallback()
    } catch (error: any) {
      console.error("=== API ERROR ===", error)
      const isUpdate = !!order.currentShipment
      showToast({
        status: "failed",
        title: isUpdate ? "Cập nhật vận đơn thất bại" : "Tạo vận đơn thất bại",
        content: error.message || "Đã có lỗi xảy ra",
      })
      throw error
    } finally {
      setSubmitting(false)
    }
  }

  return {
    form,
    selectedConfig,
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
    calculatingFee,
    feeResult,
    handleCalculateFee,
    handleFormSubmit,
    handleCancelShipment,
    resetFeeResult,
    submitting,
    cancelling,
    // Check if this is update mode (order has existing shipment)
    isUpdateMode: !!order?.currentShipment,
  }
}

