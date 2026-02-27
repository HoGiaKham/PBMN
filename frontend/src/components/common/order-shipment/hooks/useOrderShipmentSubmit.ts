"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import type { UseFormReturn } from "react-hook-form"
import { showToast } from "@/components/common/ToastMessage"
import { createOrUpdateShipment, sendShipmentToProvider, ShippingProvider } from "@/features/orders"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import type { OrderShipmentFormData } from "../schemas/order-shipment.schema"
import type { IntegrationConfig, Order } from "../types"

/**
 * Hook để xử lý submit logic cho Order Shipment Form
 * - Track changes bằng cách so sánh 2 schema (default và current)
 * - Disable nút gửi vận đơn nếu có changes chưa được lưu
 * - Có nút "quay lại" để reset về giá trị ban đầu
 */
export function useOrderShipmentSubmit(
  form: UseFormReturn<OrderShipmentFormData>,
  order: Order | null,
  selectedConfig: IntegrationConfig | null,
) {
  const [submitting, setSubmitting] = useState(false)
  const [sending, setSending] = useState(false)

  // Track default schema (giá trị ban đầu khi form được initialize)
  const defaultSchemaRef = useRef<OrderShipmentFormData | null>(null)

  // Set default schema khi form được initialize
  const setDefaultSchema = useCallback((data: OrderShipmentFormData) => {
    defaultSchemaRef.current = JSON.parse(JSON.stringify(data))
  }, [])

  // Get current form values
  const currentSchema = form.watch()

  // Check if there are changes (so sánh deep equality)
  const hasChanges = useMemo(() => {
    if (!defaultSchemaRef.current) return false

    const defaultSchema = defaultSchemaRef.current
    const current = currentSchema

    if ((defaultSchema as any).warehouseId !== (current as any).warehouseId) {
        return true
    }

    // So sánh các field chính
    if (
      defaultSchema.configId !== current.configId ||
      defaultSchema.codAmount !== current.codAmount ||
      defaultSchema.codFailedAmount !== current.codFailedAmount ||
      defaultSchema.note !== current.note
    ) {
      return true
    }

    // So sánh items
    if (defaultSchema.items.length !== current.items.length) {
      return true
    }

    for (let i = 0; i < current.items.length; i++) {
      const defaultItem = defaultSchema.items[i]
      const currentItem = current.items[i]

      if (!defaultItem) return true

      if (
        defaultItem.title !== currentItem.title ||
        defaultItem.quantity !== currentItem.quantity ||
        defaultItem.price !== currentItem.price ||
        defaultItem.weight !== currentItem.weight ||
        defaultItem.length !== currentItem.length ||
        defaultItem.width !== currentItem.width ||
        defaultItem.height !== currentItem.height ||
        defaultItem.sku !== currentItem.sku
      ) {
        return true
      }
    }

    // So sánh customer
    const defaultCustomer = defaultSchema.customer
    const currentCustomer = current.customer

    if (
      defaultCustomer.name !== currentCustomer.name ||
      defaultCustomer.phone !== currentCustomer.phone ||
      defaultCustomer.address !== currentCustomer.address ||
      defaultCustomer.provinceId !== currentCustomer.provinceId ||
      defaultCustomer.districtId !== currentCustomer.districtId ||
      defaultCustomer.wardId !== currentCustomer.wardId ||
      defaultCustomer.hamlet !== currentCustomer.hamlet ||
      defaultCustomer.providerProvinceId !== currentCustomer.providerProvinceId ||
      defaultCustomer.providerDistrictId !== currentCustomer.providerDistrictId ||
      defaultCustomer.providerWardId !== currentCustomer.providerWardId
    ) {
      return true
    }

    // So sánh pick
    const defaultPick = defaultSchema.pick
    const currentPick = current.pick

    if (
      defaultPick.name !== currentPick.name ||
      defaultPick.phone !== currentPick.phone ||
      defaultPick.address !== currentPick.address ||
      defaultPick.provinceId !== currentPick.provinceId ||
      defaultPick.districtId !== currentPick.districtId ||
      defaultPick.wardId !== currentPick.wardId ||
      defaultPick.providerProvinceId !== currentPick.providerProvinceId ||
      defaultPick.providerDistrictId !== currentPick.providerDistrictId ||
      defaultPick.providerWardId !== currentPick.providerWardId
    ) {
      return true
    }

    // So sánh providerConfig
    if (defaultSchema.providerConfig?.shopId !== current.providerConfig?.shopId) {
      return true
    }

    return false
  }, [currentSchema])

  /**
   * Reset form về giá trị ban đầu
   */
  const resetToDefault = useCallback(() => {
    if (defaultSchemaRef.current) {
      form.reset(defaultSchemaRef.current)
    }
  }, [form])

  /**
   * Validate order shipment data (gộp tất cả validation logic)
   */
  const validateOrderShipment = useCallback(
    (data: OrderShipmentFormData): string | null => {
      const isInternal = data.shippingProvider === ShippingProvider.INTERNAL

      if (!(data as any).warehouseId) {
          return "Vui lòng chọn kho xuất hàng"
      }

      // Validation cho INTERNAL
      if (isInternal) {
        // INTERNAL không được có configId
        if (data.configId && data.configId.trim() !== "") {
          return "INTERNAL provider không được có configId"
        }
        // Không cần validate thêm cho INTERNAL
        return null
      }

      // Validation cho non-internal providers
      // Cần selectedConfig
      if (!selectedConfig) {
        return "Vui lòng chọn cấu hình vận chuyển"
      }

      // Validate provider-specific config (shopId cho GHN, GHTK, VTP, SPX)
      if (
        selectedConfig.provider === IntegrationProvider.GHN ||
        selectedConfig.provider === IntegrationProvider.GHTK ||
        selectedConfig.provider === IntegrationProvider.VIETTEL_POST ||
        selectedConfig.provider === IntegrationProvider.SPX
      ) {
        if (!data.providerConfig?.shopId) {
          return "Vui lòng chọn địa chỉ lấy hàng"
        }
      }

      return null
    },
    [selectedConfig],
  )

  /**
   * Handle submit (chỉ lưu/cập nhật, không gửi provider)
   */
  const handleSubmit = useCallback(
    async (data: OrderShipmentFormData) => {
      if (!order) {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Không tìm thấy đơn hàng",
        })
        return
      }

      // Validate order shipment
      const validationError = validateOrderShipment(data)
      if (validationError) {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: validationError,
        })
        return
      }

      // Xác định isInternal sau khi validate
      const isInternal = data.shippingProvider === ShippingProvider.INTERNAL

      setSubmitting(true)
      try {
        // Build provider metadata (chỉ cho non-internal providers)
        const providerMetadata: Record<string, any> = {}

        if (!isInternal && selectedConfig) {
          // Add provider-specific fields from config
          if (selectedConfig.config?.partnerCode) {
            providerMetadata.partnerCode = selectedConfig.config.partnerCode
          }

          // Add provider-specific config from form
          if (data.providerConfig?.shopId) {
            providerMetadata.shopId = data.providerConfig.shopId
          }
        }

        if ((data as any).warehouseId) {
            providerMetadata.warehouseId = (data as any).warehouseId
        }

        // Build API DTO
        // Với INTERNAL, không cần configId
        const dto = {
          orderId: order.id,
          orderNumber: order.orderNumber || order.id,
          provider: isInternal ? ShippingProvider.INTERNAL : selectedConfig!.provider,
          // INTERNAL không cần configId (backend đã hỗ trợ optional)
          ...(isInternal ? {} : { configId: data.configId }),
          codAmount: data.codAmount,
          codFailedAmount: data.codFailedAmount,
          items: data.items.map((item) => ({
            ...(item.id ? { id: item.id } : {}),
            title: item.title,
            quantity: item.quantity,
            price: item.price,
            total: item.price * item.quantity,
            weight: item.weight,
            length: item.length,
            width: item.width,
            height: item.height,
            sku: item.sku || "",
          })),
          customer: data.customer,
          pick: data.pick,
          note: data.note,
          // Chỉ thêm providerMetadata nếu có và không phải INTERNAL
          // ...(isInternal || Object.keys(providerMetadata).length === 0 ? {} : { providerMetadata }),
          ...(Object.keys(providerMetadata).length === 0 ? {} : { providerMetadata }),
        }

        // Check if this is update or create
        const isUpdate = !!order.currentShipment

        // Build DTO với shipmentId nếu update
        const finalDto = {
          ...(isUpdate && order.currentShipment ? { shipmentId: order.currentShipment.id } : {}),
          ...dto,
        }

        const result = await createOrUpdateShipment(finalDto)

        // Update default schema sau khi submit thành công
        setDefaultSchema(data)

        showToast({
          status: "success",
          title: isUpdate ? "Cập nhật vận đơn thành công" : "Tạo vận đơn thành công",
          content: isUpdate ? "Vận đơn đã được cập nhật" : "Vận đơn đã được tạo",
        })

        return result
      } catch (error: any) {
        console.error("=== SUBMIT ERROR ===", error)
        const errorMessage = error?.response?.data?.message || error?.message || "Đã có lỗi xảy ra"
        showToast({
          status: "failed",
          title: "Lỗi",
          content: errorMessage,
        })
        throw error
      } finally {
        setSubmitting(false)
      }
    },
    [order, selectedConfig, validateOrderShipment, setDefaultSchema, form],
  )

  /**
   * Handle send shipment to provider (chỉ gửi, không update)
   */
  const handleSendToProvider = useCallback(async () => {
    if (!order) {
      console.error("Missing order")
      return
    }

    // Check if there are unsaved changes
    if (hasChanges) {
      showToast({
        status: "failed",
        title: "Vui lòng cập nhật trước",
        content: "Bạn có thay đổi chưa được lưu. Vui lòng cập nhật vận đơn trước khi gửi.",
      })
      return
    }

    setSending(true)
    try {
      const result = await sendShipmentToProvider(order.id)

      showToast({
        status: "success",
        title: "Gửi vận đơn thành công",
        content: "Vận đơn đã được gửi sang nhà vận chuyển",
      })

      return result
    } catch (error: any) {
      console.error("=== SEND ERROR ===", error)
      const errorMessage =
        error?.response?.data?.message || error?.message || "Đã có lỗi xảy ra khi gửi vận đơn"
      showToast({
        status: "failed",
        title: "Gửi vận đơn thất bại",
        content: errorMessage,
      })
      throw error
    } finally {
      setSending(false)
    }
  }, [order, hasChanges])

  return {
    submitting,
    sending,
    hasChanges,
    setDefaultSchema,
    resetToDefault,
    handleSubmit,
    handleSendToProvider,
  }
}
