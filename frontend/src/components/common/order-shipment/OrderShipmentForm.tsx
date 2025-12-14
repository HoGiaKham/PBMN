"use client"

import { memo, useMemo, useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { FormProvider } from "react-hook-form"
import { getOrderById, OrderStatus } from "@/features/orders"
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
import { OrderShipmentHeader } from "./components/order-change/OrderShipmentHeader"
import type { OrderShipmentFormProps } from "./types"
import { ShipmentStatus } from "@/lib/shared/enums"
import { queryClientParams } from "@/lib/server"

/**
 * Order Shipment Form - Refactored with modular structure
 * - Uses React Hook Form + Zod validation
 * - Context for state sharing
 * - Custom hooks for logic separation
 * - Modular components for each section
 */
const OrderShipmentForm = memo(
  ({
    orderId,
    configs,
    loadingConfigs,
    onSubmit: onSubmitCallback,
    onCancel,
  }: OrderShipmentFormProps) => {
    const queryClient = useQueryClient()

    // Fetch order detail để có đầy đủ items và currentShipment
    const { data: order, isLoading: isLoadingOrder } = useQuery({
      queryKey: ["orders", orderId, "detail"],
      queryFn: () => getOrderById(orderId),
      enabled: !!orderId,
      ...queryClientParams,
    })

    // Tính toán các quyền dựa trên order status và shipment status
    // Nhân viên kho chỉ có thể edit shipment khi order status khác NEW
    const shipmentPermissions = useMemo(() => {
      const currentShipment = order?.currentShipment
      const shipmentStatus = currentShipment?.status
      const orderStatus = order?.orderStatus

      // Nhân viên kho chỉ có thể edit khi order status khác NEW
      const canEdit = orderStatus !== "new"

      // Có thể tạo vận đơn: chưa có shipment hoặc shipment là DRAFT
      const canCreateShipment =
        canEdit && (!currentShipment || shipmentStatus === ShipmentStatus.DRAFT)

      // Có thể cập nhật vận đơn: có shipment (bất kỳ status nào, trừ cancelled)
      const canUpdateShipment =
        canEdit && !!currentShipment && shipmentStatus !== ShipmentStatus.CANCELLED

      // Có thể hủy vận đơn: có shipment, đã gửi sang provider (khác DRAFT và CANCELLED)
      const canCancelShipment =
        canEdit &&
        !!currentShipment &&
        shipmentStatus !== ShipmentStatus.CANCELLED &&
        shipmentStatus !== ShipmentStatus.DRAFT

      // Có thể gửi vận đơn: order status là CONFIRMED hoặc shipment status là DRAFT
      const canSendShipment =
        canEdit &&
        (orderStatus === OrderStatus.CONFIRMED || shipmentStatus === ShipmentStatus.DRAFT)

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
    // Không đóng modal, chỉ refetch data để update UI
    const wrappedCallback = useCallback(async () => {
      // Invalidate order detail cache - useQuery sẽ tự động refetch
      // Không cần gọi refetchQueries vì invalidateQueries đã trigger refetch tự động
      if (orderId) {
        await queryClient.invalidateQueries({
          queryKey: ["orders", orderId, "detail"],
        })
      }

      // Gọi onSubmitCallback nếu có (parent có thể cần refetch list, nhưng không đóng modal)
      // Parent component sẽ tự quyết định có đóng modal hay không
      await onSubmitCallback()
    }, [onSubmitCallback, queryClient, orderId])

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
      isInitializing,
    } = useOrderShipmentForm(order || null, configs, wrappedCallback)

    // Handle submit (chỉ update, không gửi vận đơn)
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
        // Gọi handleFormSubmit với forceSendProvider = false (chỉ update)
        await form.handleSubmit((data) => handleFormSubmit(data, false))()
      } catch (error) {
        console.error("=== SUBMIT ERROR ===", error)
      }
    }, [form, handleFormSubmit])

    // Handle send shipment (vừa update vừa gửi vận đơn)
    const handleSendShipment = useCallback(async () => {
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
        // Gọi handleFormSubmit với forceSendProvider = true (vừa update vừa gửi vận đơn)
        await form.handleSubmit((data) => handleFormSubmit(data, true))()
      } catch (error: any) {
        // handleFormSubmit đã show toast rồi, nhưng nếu error không có message thì show generic message
        if (!error?.message && !error?.response?.data?.message) {
          showToast({
            status: "failed",
            title: "Gửi vận đơn thất bại",
            content: "Đã có lỗi xảy ra khi gửi vận đơn. Vui lòng thử lại.",
          })
        }
        // Nếu đã có message thì handleFormSubmit đã show toast rồi, không cần show lại
      }
    }, [form, handleFormSubmit])

    // Handle calculate fee with validation
    const onCalculateFee = useCallback(async () => {
      const result = await handleCalculateFee()
      if (result && !result.success) {
        console.error(result.error)
      }
    }, [handleCalculateFee])

    // Handle show history
    const handleShowHistory = useCallback(() => {
      // TODO: Implement history modal
      console.log("Show shipment history")
    }, [])

    // Context value
    const contextValue = useMemo(
      () => ({
        order: order || null,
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
      }),
      [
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
      ],
    )

    if (isLoadingOrder || loadingConfigs || isInitializing) {
      return (
        <div className="flex flex-col min-w-[90vw] min-h-[90vh]">
          <div className="w-full h-full flex items-center justify-center text-slate-500">
            {isLoadingOrder && "Đang tải thông tin đơn hàng..."}
            {!isLoadingOrder && loadingConfigs && "Đang tải cấu hình vận chuyển..."}
            {!isLoadingOrder && !loadingConfigs && isInitializing && "Đang khởi tạo form..."}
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

    if (configs.length === 0) {
      return (
        <div className="flex flex-col min-w-[90vw] min-h-[90vh]">
          <div className="w-full h-full flex items-center justify-center text-slate-500">
            Không có cấu hình vận chuyển nào được cấu hình
          </div>
        </div>
      )
    }

    return (
      <OrderShipmentProvider value={contextValue}>
        <FormProvider {...form}>
          <div className="flex flex-col min-w-[90vw]">
            {/* Header */}
            <OrderShipmentHeader
              order={order}
              selectedConfig={selectedConfig}
              shipmentPermissions={shipmentPermissions}
              calculatingFee={calculatingFee}
              cancelling={cancelling}
              submitting={submitting}
              onCalculateFee={onCalculateFee}
              onSendShipment={handleSendShipment}
              onCancelShipment={handleCancelShipment}
              onShowHistory={handleShowHistory}
              onOrderUpdated={(updatedOrder) => {
                // Update order trong query cache
                queryClient.setQueryData(["orders", orderId, "detail"], updatedOrder)
              }}
            />

            {/* Scrollable Content */}
            <div className="flex-1 overflow-hidden">
              <div className="grid grid-cols-[2fr_3fr] h-[75vh]">
                {/* Left Column: Customer & Address Display (from Order) + Items + Summary */}
                <div className="h-full border-r border-line overflow-y-scroll custom-scrollbar">
                  <div className="border-r border-line min-h-fit h-full">
                    <CustomerDisplaySection />
                    <OrderItemsSection />
                    <OrderSummarySection />
                  </div>
                </div>

                {/* Right Column: Config + Customer Info (with Mapped Address) + Package Summary + Shipment Items + Notes */}
                <div className="h-full overflow-y-scroll custom-scrollbar">
                  <div className="border-r border-line min-h-fit h-full">
                    <ShippingConfigSection />
                    <CustomerInfoSection />
                    <PackageSummarySection />
                    <OrderShipmentItemsSection />
                    <NotesSection />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <FormActions />
          </div>
        </FormProvider>
      </OrderShipmentProvider>
    )
  },
)

OrderShipmentForm.displayName = "OrderShipmentForm"

export default OrderShipmentForm
