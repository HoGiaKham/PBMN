"use client"

import { memo, useMemo, useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { FormProvider } from "react-hook-form"
import { getOrderById } from "@/features/orders"
import { showToast } from "@/components/common/ToastMessage"
import { OrderShipmentProvider } from "./context/OrderShipmentContext"
import { useOrderShipmentForm } from "./hooks/useOrderShipmentForm"
import OrderSummarySection from "./components/order-default/OrderSummarySection"
import CustomerDisplaySection from "./components/order-default/CustomerDisplaySection"
import CustomerInfoSection from "./components/order-change/CustomerInfoSection"
import ShippingConfigSection from "./components/order-change/ShippingConfigSection"
import OrderItemsSection from "./components/order-default/OrderItemsSection"
import OrderShipmentItemsSection from "./components/order-change/OrderShipmentItemsSection"
import NotesSection from "./components/order-change/NotesSection"
import PackageSummarySection from "./components/order-change/PackageSummarySection"
import FormActions from "./components/order-change/FormActions"
import type { OrderShipmentFormProps } from "./types"

/**
 * Order Shipment Form - Refactored with modular structure
 * - Uses React Hook Form + Zod validation
 * - Context for state sharing
 * - Custom hooks for logic separation
 * - Modular components for each section
 */
const OrderShipmentForm = memo(({
  order: initialOrder,
  configs,
  loadingConfigs,
  onSubmit: onSubmitCallback,
  onCancel,
}: OrderShipmentFormProps) => {
  const queryClient = useQueryClient()

  // Fetch order detail để có đầy đủ items và currentShipment
  const { data: fetchedOrder, isLoading: isLoadingOrder } = useQuery({
    queryKey: ["orders", initialOrder?.id, "detail"],
    queryFn: () => getOrderById(initialOrder!.id),
    enabled: !!initialOrder?.id,
    staleTime: 1000 * 60 * 5,
  })

  const order = useMemo(() => fetchedOrder || initialOrder, [fetchedOrder, initialOrder])

  // Tính toán các quyền dựa trên order status và shipment status
  // Nhân viên kho chỉ có thể edit shipment khi order status khác NEW
  const shipmentPermissions = useMemo(() => {
    const currentShipment = order?.currentShipment
    const shipmentStatus = currentShipment?.status
    const orderStatus = order?.orderStatus
    
    // Nhân viên kho chỉ có thể edit khi order status khác NEW
    const canEdit = orderStatus !== "new"
    
    // Có thể tạo vận đơn: chưa có shipment hoặc shipment là DRAFT
    const canCreateShipment = canEdit && (!currentShipment || shipmentStatus === "draft")
    
    // Có thể cập nhật vận đơn: có shipment (bất kỳ status nào, trừ cancelled)
    const canUpdateShipment = canEdit && !!currentShipment && shipmentStatus !== "cancelled"
    
    // Có thể hủy vận đơn: có shipment, đã gửi sang provider (khác DRAFT và CANCELLED)
    const canCancelShipment = canEdit && !!currentShipment && 
                              shipmentStatus !== "cancelled" && 
                              shipmentStatus !== "draft"
    
    // Có thể gửi vận đơn: order status là CONFIRMED hoặc shipment status là DRAFT
    const canSendShipment = canEdit && (
      orderStatus === "confirmed" || 
      shipmentStatus === "draft"
    )
    
    return {
      canEdit,
      canCreateShipment,
      canUpdateShipment,
      canUpdate: canEdit, // Alias for canEdit
      canCancelShipment,
      canSendShipment,
    }
  }, [order?.currentShipment, order?.orderStatus])

  // Wrapped callback to invalidate cache after successful submit/cancel
  const wrappedCallback = useCallback(async () => {
    await onSubmitCallback()
    
    // Invalidate order detail cache to refetch fresh data
    if (initialOrder?.id) {
      await queryClient.invalidateQueries({
        queryKey: ["orders", initialOrder.id, "detail"],
      })
    }
  }, [onSubmitCallback, queryClient, initialOrder?.id])

  // Main form hook (tổng hợp tất cả logic)
  const {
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
    submitting,
    cancelling,
    isCreateMode,
    isUpdateMode,
  } = useOrderShipmentForm(order, configs, wrappedCallback)

  // Handle submit
  const onSubmit = useCallback(async () => {
    const errors = form.formState.errors
    if (Object.keys(errors).length > 0) {
      console.error("=== VALIDATION ERRORS ===", errors)

      // Show validation errors
      const firstError = Object.values(errors)[0]
      const errorMessage = firstError?.message || "Vui lòng kiểm tra lại thông tin"

      showToast({
        status: "failed",
        title: "Thiếu thông tin",
        content: String(errorMessage),
      })
      return
    }

    try {
      await form.handleSubmit(handleFormSubmit as any)()
    } catch (error) {
      console.error("=== SUBMIT ERROR ===", error)
    }
  }, [form, handleFormSubmit])

  // Handle calculate fee with validation
  const onCalculateFee = useCallback(async () => {
    const result = await handleCalculateFee()
    if (result && !result.success) {
      console.error(result.error)
    }
  }, [handleCalculateFee])

  // Context value
  const contextValue = useMemo(() => ({
    order,
    orderItems: order?.items || [],
    configs,
    loadingConfigs,
    selectedConfig,
    orderProvinceId: order?.shippingProvinceId || null,
    orderDistrictId: order?.shippingDistrictId || null,
    orderWardId: order?.shippingWardId || null,
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
    calculatingFee,
    feeResult,
    onCalculateFee,
    submitting,
    onSubmit,
    onCancel,
    onCancelShipment: handleCancelShipment,
    cancelling,
    isCreateMode,
    isUpdateMode,
    ...shipmentPermissions,
  }), [
    order,
    configs,
    loadingConfigs,
    selectedConfig,
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
    calculatingFee,
    feeResult,
    onCalculateFee,
    submitting,
    onSubmit,
    onCancel,
    handleCancelShipment,
    cancelling,
    isCreateMode,
    isUpdateMode,
    shipmentPermissions,
  ])

  if (isLoadingOrder) {
    return (
      <div className="flex flex-col min-w-[90vw] min-h-[90vh]">
        <div className="w-full h-full flex items-center justify-center text-slate-500">
          Đang tải thông tin đơn hàng...
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col min-w-[90vw] min-h-[90vh]">
        <div className="w-full h-full flex items-center justify-center text-slate-500">
          Không tìm thấy thông tin đơn hàng
        </div>
      </div>
    )
  }

  return (
    <OrderShipmentProvider value={contextValue}>
      <FormProvider {...form}>
        <div className="flex flex-col min-w-[90vw]">
          {/* Header */}
          <header className="px-4 py-3 border-b border-line flex items-center justify-between">
            <div className="flex items-center gap-4">
              <p className="text-[0.825rem] uppercase tracking-wide text-primary font-semibold">
                Đơn hàng #{order.orderNumber}
              </p>
              {(order.customerPhone || form.watch("customer.phone")) && (
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="text-xs">📞</span>
                  <span className="text-sm font-medium">{form.watch("customer.phone")}</span>
                </div>
              )}
              {order.lastShipment && (
                <div className="flex items-center gap-1.5 text-slate-600">
                  <span className="text-xs">📦</span>
                  <span className="text-sm font-medium">{order.lastShipment.trackingNumber}</span>
                  <span className="text-sm font-medium">{order.lastShipment.shippingProvider}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* History Button - Always show */}
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded hover:bg-slate-50"
                onClick={() => {
                  // TODO: Implement history modal
                  console.log("Show shipment history")
                }}
              >
                Lịch sử đơn hàng
              </button>

              {/* Cancel Shipment Button */}
              {shipmentPermissions.canCancelShipment && (
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-300 rounded hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleCancelShipment}
                  disabled={cancelling}
                >
                  {cancelling ? "Đang hủy..." : "Hủy vận đơn"}
                </button>
              )}
            </div>
          </header>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-hidden">
            <div className="grid grid-cols-[2fr_3fr] h-[75vh]">
              {/* Left Column: Customer & Address Display (from Order) + Items + Summary */}
              <div className="h-full border-r border-line overflow-y-auto custom-scrollbar">
                <CustomerDisplaySection />
                <OrderItemsSection />
                <OrderSummarySection />
              </div>

              {/* Right Column: Config + Customer Info (with Mapped Address) + Package Summary + Shipment Items + Notes */}
              <div className="h-full overflow-y-auto custom-scrollbar">
                <ShippingConfigSection />
                <CustomerInfoSection />
                <PackageSummarySection />
                <OrderShipmentItemsSection />
                <NotesSection />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <FormActions />
        </div>
      </FormProvider>
    </OrderShipmentProvider>
  )
})

OrderShipmentForm.displayName = "OrderShipmentForm"

export default OrderShipmentForm

