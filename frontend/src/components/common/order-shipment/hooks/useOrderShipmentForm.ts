"use client"

import { showToast } from "@/components/common/ToastMessage"
import { cancelShipment, createOrUpdateShipment } from "@/features/orders"
import type { OrderShipmentItem } from "@/features/orders/types/order.types"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { ShipmentStatus, ShippingProvider } from "@/lib/shared/enums/order.enums"
import { zodResolver } from "@hookform/resolvers/zod"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { orderShipmentSchema, type OrderShipmentFormData } from "../schemas/order-shipment.schema"
import type { IntegrationConfig, Order } from "../types"
import { useAddressMapping } from "./useAddressMapping"
import { useFeeCalculation } from "./useFeeCalculation"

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

  // Track initialized orderId để tránh reset lại khi order không đổi
  const initializedOrderIdRef = useRef<string | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)

  // React Hook Form
  const form = useForm<OrderShipmentFormData>({
    resolver: zodResolver(orderShipmentSchema) as any,
    defaultValues: {
      shippingProvider: ShippingProvider.INTERNAL,
      configId: "",
      warehouseId: "",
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
        phone: "",
        address: "",
        provinceId: "",
        districtId: "",
        wardId: "",
        providerProvinceId: "",
        providerDistrictId: "",
        providerWardId: "",
      },
      providerConfig: {
        shopId: "",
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

  // Initialize form values khi có đầy đủ dữ liệu (order và configs)
  useEffect(() => {
    // Reset initialized state khi order thay đổi
    if (order && initializedOrderIdRef.current !== order.id) {
      setIsInitialized(false)
    }

    // Chỉ initialize khi có order và configs, và chưa initialize cho order này
    if (!order || configs.length === 0 || initializedOrderIdRef.current === order.id) {
      return
    }

    // Lấy shipment theo thứ tự ưu tiên: currentShipment → lastShipment → null
    const activeShipment = order.currentShipment || order.lastShipment || null
    const shipmentStatus = activeShipment?.status
    const isUpdate = !!activeShipment && shipmentStatus !== ShipmentStatus.CANCELLED

    // Lấy items theo thứ tự ưu tiên: currentShipment.items → lastShipment.items → order.items
    const itemsToSet = (
      order.currentShipment?.items ||
      order.lastShipment?.items ||
      order.items ||
      []
    ).map((item) => {
      const shipmentItem = item as OrderShipmentItem | typeof item
      return {
        id: item.id,
        title: String(item.title || ""),
        sku: String(item.sku || ""),
        quantity: Math.floor(Number(item.quantity) || 1),
        price: Math.floor(Number(item.price) || 0),
        weight: Math.floor(Number(item.weight) || 100),
        length: Math.floor(Number(item.length) || 10),
        width: Math.floor(Number(item.width) || 10),
        height: Math.floor(Number(item.height) || 10),
        orderItemId:
          "orderItemId" in shipmentItem && shipmentItem.orderItemId !== null
            ? shipmentItem.orderItemId
            : undefined,
      }
    })

    if (isUpdate && activeShipment) {
      // Update mode: dùng dữ liệu từ shipment (ưu tiên currentShipment, fallback lastShipment)
      const shipmentCustomer = activeShipment.customer || {}
      const shipmentPick = activeShipment.pick || {}
      const shipmentMetadata = activeShipment.metadata || {}

      reset({
        shippingProvider: activeShipment.shippingProvider,
        configId: shipmentMetadata.configId || "",
        warehouseId: (shipmentMetadata as any).warehouseId || "",
        codAmount:  activeShipment.codAmount || undefined,
        codFailedAmount: 50000,
        items: itemsToSet,
        customer: {
          name: shipmentCustomer.name ?? "",
          phone: shipmentCustomer.phone ?? "",
          address: shipmentCustomer.address ?? "",
          provinceId: shipmentCustomer.provinceId ?? "",
          districtId: shipmentCustomer.districtId ?? "",
          wardId: shipmentCustomer.wardId ?? "",
          hamlet: shipmentCustomer.hamlet ?? "",
          providerProvinceId: shipmentCustomer.providerProvinceId ?? "",
          providerDistrictId: shipmentCustomer.providerDistrictId ?? "",
          providerWardId: shipmentCustomer.providerWardId ?? "",
        },
        pick: {
          name: shipmentPick.name ?? "",
          phone: shipmentPick.phone ?? "",
          address: shipmentPick.address ?? "",
          provinceId: shipmentPick.provinceId ?? "",
          districtId: shipmentPick.districtId ?? "",
          wardId: shipmentPick.wardId ?? "",
          providerProvinceId: shipmentPick.providerProvinceId ?? "",
          providerDistrictId: shipmentPick.providerDistrictId ?? "",
          providerWardId: shipmentPick.providerWardId ?? "",
        },
        providerConfig: {
          shopId: shipmentMetadata.shopId ?? "",
        },
        note: activeShipment.notes ?? "",
      })
    } else {
      // Create mode: dùng dữ liệu từ order (fallback khi không có shipment)
      reset({
        shippingProvider: ShippingProvider.INTERNAL,
        warehouseId: "",
        configId: "",
        codAmount: Math.floor(order.totalAmount || 0),
        codFailedAmount: 50000,
        items: itemsToSet,
        customer: {
          name: order.customer?.name || "",
          phone: order.customerPhone || order.customer?.phones?.[0]?.national || "",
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
          phone: "",
          address: "",
          provinceId: "",
          districtId: "",
          wardId: "",
          providerProvinceId: "",
          providerDistrictId: "",
          providerWardId: "",
        },
        providerConfig: {
          shopId: "",
        },
        note: order.customerNote || order.notes || "",
      })

      // Auto-select config đầu tiên khi create mode
      if (configs.length > 0) {
        setValue("configId", configs[0].id)
      }
    }

    // Đánh dấu đã initialize cho order này
    initializedOrderIdRef.current = order.id
    setIsInitialized(true)
  }, [order, configs, reset, setValue])

  // Tính toán isInitializing: chưa có order hoặc chưa initialize
  // NOTE: Không coi `configs.length === 0` là "đang khởi tạo",
  // để component có thể hiển thị thông báo "Không có cấu hình vận chuyển...".
  const isInitializing = useMemo(() => {
    if (!order) return true
    if (configs.length === 0) return false
    return !isInitialized || initializedOrderIdRef.current !== order.id
  }, [order, configs.length, isInitialized])

  // Order address IDs - ưu tiên từ shipment (currentShipment → lastShipment) → order
  const orderProvinceId = useMemo(() => {
    const activeShipment = order?.currentShipment || order?.lastShipment || null
    return activeShipment?.customer?.provinceId || order?.shippingProvinceId || null
  }, [order?.currentShipment, order?.lastShipment, order?.shippingProvinceId])

  const orderDistrictId = useMemo(() => {
    const activeShipment = order?.currentShipment || order?.lastShipment || null
    return activeShipment?.customer?.districtId || order?.shippingDistrictId || null
  }, [order?.currentShipment, order?.lastShipment, order?.shippingDistrictId])

  const orderWardId = useMemo(() => {
    const activeShipment = order?.currentShipment || order?.lastShipment || null
    return activeShipment?.customer?.wardId || order?.shippingWardId || null
  }, [order?.currentShipment, order?.lastShipment, order?.shippingWardId])

  // Callback để auto-select address sau khi mapping load - Set cả internalId và providerAddressId
  const handleAutoSelectAddress = useCallback(
    (
      field: "provinceId" | "districtId" | "wardId",
      internalId: string,
      providerAddressId: string,
    ) => {
      setValue(`customer.${field}`, internalId)
      setValue(
        `customer.provider${field.charAt(0).toUpperCase() + field.slice(1)}` as any,
        providerAddressId,
      )
    },
    [setValue],
  )

  // Address mapping hook - chỉ chạy sau khi form đã được initialize
  const {
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
  } = useAddressMapping({
    provider: (!isInitializing && selectedConfig?.provider) || null,
    orderProvinceId: (!isInitializing && orderProvinceId) || null,
    orderDistrictId: (!isInitializing && orderDistrictId) || null,
    orderWardId: (!isInitializing && orderWardId) || null,
    onAutoSelect: handleAutoSelectAddress,
  })

  // Fee calculation hook
  const { calculatingFee, feeResult, calculateFee, resetFeeResult } = useFeeCalculation()

  // Tính toán isCreateMode và isUpdateMode từ order
  // - Create: chưa có shipment (cả currentShipment và lastShipment) hoặc shipment bị hủy (CANCELLED)
  // - Update: có shipment (currentShipment hoặc lastShipment) và status khác CANCELLED
  // Ưu tiên: currentShipment → lastShipment
  const { isCreateMode, isUpdateMode } = useMemo(() => {
    const activeShipment = order?.currentShipment || order?.lastShipment || null
    const shipmentStatus = activeShipment?.status
    const isCreate = !activeShipment || shipmentStatus === ShipmentStatus.CANCELLED
    const isUpdate = !isCreate
    return { isCreateMode: isCreate, isUpdateMode: isUpdate }
  }, [order?.currentShipment, order?.lastShipment])

  /**
   * Handle calculate fee
   */
  const handleCalculateFee = async () => {
    if (!order || !selectedConfig) return

    const formData = form.getValues()

    if (formData.items.length === 0) {
      return { success: false, error: "Vui lòng thêm ít nhất một sản phẩm" }
    }

    if (
      !formData.customer.provinceId ||
      !formData.customer.districtId ||
      !formData.customer.wardId
    ) {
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
  const validateProviderConfig = useCallback(
    (data: OrderShipmentFormData): string | null => {
      if (!selectedConfig) return "Vui lòng chọn cấu hình vận chuyển"

      // GHN requires shopId
      if (selectedConfig.provider === IntegrationProvider.GHN) {
        if (!data.providerConfig?.shopId) {
          return "Vui lòng chọn shop GHN"
        }
      }

      return null
    },
    [selectedConfig],
  )

  /**
   * Handle cancel shipment
   */
  const handleCancelShipment = async () => {
    if (!order?.currentShipment) {
      console.error("No shipment to cancel")
      return
    }

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn hủy vận đơn ${order.currentShipment.trackingNumber}?`,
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
   * @param data Form data
   * @param forceSendProvider Force send to provider (for send button)
   */
  const handleFormSubmit = useCallback(
    async (data: OrderShipmentFormData, forceSendProvider?: boolean) => {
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

        // Add provider-specific fields from config
        if (selectedConfig.config?.partnerCode) {
          providerMetadata.partnerCode = selectedConfig.config.partnerCode
        }

        // Add provider-specific config from form
        if (data.providerConfig?.shopId) {
          providerMetadata.shopId = data.providerConfig.shopId
        }

        if (data.warehouseId) {
          providerMetadata.warehouseId = data.warehouseId;
        }

        // Build API DTO - trực tiếp từ form data, không cần build lại
        const dto = {
          orderId: order.id,
          provider: selectedConfig.provider,
          configId: data.configId,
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
            sku: item.sku,
          })),
          customer: data.customer,
          pick: data.pick,
          note: data.note,
          providerMetadata: Object.keys(providerMetadata).length > 0 ? providerMetadata : undefined,
        }

        // Check if this is update or create
        const isUpdate = !!order.currentShipment

        // Xác định có gửi sang provider hay không
        // - Nếu forceSendProvider = true → gửi (nút "Gửi vận đơn")
        // - Nếu forceSendProvider = false → chỉ update, không gửi (nút "Cập nhật vận đơn")
        // Logic cũ (tự động gửi) đã bị loại bỏ để user có quyền kiểm soát hoàn toàn
        const isSendProvider = forceSendProvider === true

        // Build DTO với shipmentId nếu update
        const finalDto = {
          ...(isUpdate && order.currentShipment ? { shipmentId: order.currentShipment.id } : {}),
          ...dto,
          isSendProvider,
        }

        const result = await createOrUpdateShipment(finalDto)

        showToast({
          status: "success",
          title: isSendProvider
            ? isUpdate
              ? "Cập nhật và gửi vận đơn thành công"
              : "Tạo và gửi vận đơn thành công"
            : isUpdate
              ? "Cập nhật vận đơn thành công"
              : "Tạo vận đơn thành công",
          content: isSendProvider
            ? `Đơn #${order.orderNumber} đã được gửi sang nhà vận chuyển với mã ${result.trackingNumber || ""}`
            : `Đơn #${order.orderNumber} đã được lưu ở trạng thái DRAFT.`,
        })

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
    },
    [order, selectedConfig, validateProviderConfig, onSubmitCallback],
  )

  /**
   * Handle send shipment to provider
   * Gọi handleFormSubmit với forceSendProvider = true
   */
  const handleSendShipment = useCallback(
    async (data: OrderShipmentFormData) => {
      await handleFormSubmit(data, true)
    },
    [handleFormSubmit],
  )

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
    handleSendShipment,
    handleCancelShipment,
    resetFeeResult,
    submitting,
    cancelling,
    isCreateMode,
    isUpdateMode,
    isInitializing,
  }
}
