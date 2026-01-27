"use client"

import { formatCurrency } from "@/lib/server"
import { memo, useState, useRef, useCallback, useEffect } from "react"
import { FormProvider, useWatch } from "react-hook-form"
import type { Order } from "@/features/orders"
import type { TelesalesTask, UserInGroup } from "@/features/telesales/types"
import { CustomerInfoSection } from "./components/CustomerInfoSection"
import { OrderStatusHeader } from "./components/OrderStatusHeader"
import { ShippingConfigSection } from "./components/ShippingConfigSection"
import { OrderProductsSection } from "./components/OrderProductsSection"
import { useTelesaleOrderForm } from "./hooks/useTelesaleOrderForm"
import { useCustomerLookup } from "./hooks/useCustomerLookup"
import { useAddressManagement } from "./hooks/useAddressManagement"
import { useOrderItemManagement } from "./hooks/useProductManagement"
import CurrencyInput from "@/components/common/form/CurrencyInput"
import type { ProductInFlow } from "./types"

interface TelesaleOrderFormProps {
  task: TelesalesTask
  order?: Order | null
  onSuccess?: (order: Order) => void
  onCancel?: () => void
  availableProducts: ProductInFlow[]
  readOnly?: boolean
  availableUsers?: UserInGroup[]
}

/**
 * Component wrapper để gọi các hook con sau FormProvider
 */
function TelesaleOrderFormContent({
  task,
  order,
  availableProducts,
  readOnly,
  onSuccess,
  onCancel,
  availableUsers,
  orderFormData,
}: TelesaleOrderFormProps & { orderFormData: ReturnType<typeof useTelesaleOrderForm> }) {
  // Các hook con phải được gọi sau FormProvider
  const customerLookup = useCustomerLookup({ task, order })
  const addressManagement = useAddressManagement({ enabled: true })

  const {
    form,
    errors,
    isSubmitting,
    updateField,
    totalAmount,
    isFormDisabled,
    integrationConfigs,
    isLoadingIntegrationConfigs,
    providerMappings,
    isCheckingMappings,
    hasAddressSelected,
    isShippingConfigDisabled,
    handleSubmit,
  } = orderFormData

  // Item management - truyền control trực tiếp từ form instance
  const itemManagement = useOrderItemManagement({
    control: form.control,
    name: "items",
  })

  // Chỉ watch các field cần thiết cho UI - không watch toàn form
  const discount = useWatch({ control: form.control, name: "discount", defaultValue: 0 })

  // Panel resize state
  const [leftPanelWidth, setLeftPanelWidth] = useState(40) // percentage
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Handle mouse down on splitter
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true)
    e.preventDefault()
  }, [])

  // Handle mouse move for dragging
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return

    const containerRect = containerRef.current.getBoundingClientRect()
    const containerWidth = containerRect.width
    const mouseX = e.clientX - containerRect.left

    // Calculate percentage (with min/max constraints)
    const minWidthPercent = 20 // minimum 20%
    const maxWidthPercent = 70 // maximum 70%

    let newWidthPercent = (mouseX / containerWidth) * 100
    newWidthPercent = Math.max(minWidthPercent, Math.min(maxWidthPercent, newWidthPercent))

    setLeftPanelWidth(newWidthPercent)
  }, [isDragging])

  // Handle mouse up to stop dragging
  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  // Add global mouse event listeners when dragging
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  // Handle window resize to maintain panel proportions
  useEffect(() => {
    const handleResize = () => {
      // Keep the current proportions on window resize
      // The panels will automatically adjust due to percentage widths
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return (
    <div className="overflow-hidden">
      <div className="w-[90vw] overflow-y-hidden">
        <div className="flex flex-col gap-0">
          <OrderStatusHeader
            order={order}
            assignedUserId={task?.assignedUserId}
            onStatusUpdated={onSuccess}
            updateField={updateField}
            disabled={isFormDisabled}
            users={availableUsers || []}
          />

          <div
            ref={containerRef}
            className="bg-white flex-1 min-h-[72vh] h-[72vh] max-h-[72vh] flex gap-0 relative"
          >
            {/* Left Panel */}
            <div
              className="flex flex-col min-w-[200px] max-w-[70%]"
              style={{ width: `${leftPanelWidth}%`, height: '100%' }}
            >
              <div className="overflow-y-auto custom-scrollbar" style={{ maxHeight: '72vh' }}>
                <div className="border-r border-line">
                  <CustomerInfoSection
                    control={form.control}
                    errors={errors}
                    availablePhones={customerLookup.availablePhones}
                    isLookingUpCustomer={customerLookup.isLookingUpCustomer}
                    lookupCustomers={customerLookup.lookupCustomers}
                    showCustomerSelector={customerLookup.showCustomerSelector}
                    selectedCustomerId={customerLookup.selectedCustomerId}
                    onSelectCustomer={customerLookup.handleSelectCustomer}
                    onManualLookup={customerLookup.handleManualLookup}
                    onFieldChange={updateField}
                    disabled={isFormDisabled}
                    provinces={addressManagement.provinces}
                    districts={addressManagement.districts}
                    wards={addressManagement.wards}
                    isProvincesLoading={addressManagement.isProvincesLoading}
                    isDistrictsLoading={addressManagement.isDistrictsLoading}
                    isWardsLoading={addressManagement.isWardsLoading}
                    onProvinceChange={addressManagement.handleProvinceChange}
                    onDistrictChange={addressManagement.handleDistrictChange}
                    onWardChange={addressManagement.handleWardChange}
                    orderId={order?.id}
                    orderInternalNotes={order?.internalNotes}
                  />
                </div>
              </div>
            </div>

            {/* Splitter */}
            <div
              className="w-3 bg-slate-200 hover:bg-slate-300 active:bg-slate-400 cursor-col-resize transition-colors relative group flex-shrink-0 select-none border-x border-slate-300"
              onMouseDown={handleMouseDown}
              title="Click và kéo để thay đổi kích thước cột trái/phải"
            >
              {/* Visual indicator - always visible */}
              <div className="absolute inset-y-0 left-1/2 transform -translate-x-1/2 w-0.5 bg-slate-400 group-hover:bg-slate-600 transition-colors" />
              {/* Grip lines - more prominent */}
              <div className="absolute inset-y-0 left-1/2 transform -translate-x-1/2 flex flex-col items-center justify-center space-y-1.5">
                <div className="w-0.5 h-6 bg-slate-500 group-hover:bg-slate-700 rounded-full transition-colors" />
                <div className="w-0.5 h-6 bg-slate-500 group-hover:bg-slate-700 rounded-full transition-colors" />
              </div>
              {/* Drag zone indicator on hover */}
              <div className="absolute inset-0 bg-slate-400 opacity-0 group-hover:opacity-10 transition-opacity pointer-events-none" />
            </div>

            {/* Right Panel */}
            <div
              className="min-h-[72vh] h-[72vh] max-h-[72vh] flex flex-col border-l border-line flex-1"
              style={{ width: `${100 - leftPanelWidth}%`, minWidth: '300px' }}
            >
              <ShippingConfigSection
                configs={integrationConfigs}
                isLoading={isLoadingIntegrationConfigs}
                providerMappings={providerMappings}
                isCheckingMappings={isCheckingMappings}
                hasAddressSelected={hasAddressSelected}
                disabled={isShippingConfigDisabled}
              />

              <div className="flex-1 min-h-0 flex flex-col">
                <OrderProductsSection
                  control={form.control}
                  itemFields={itemManagement.itemFields}
                  availableProducts={availableProducts}
                  onAddItem={itemManagement.addOrderItem}
                  onRemoveItem={itemManagement.removeOrderItem}
                  onUpdateItem={itemManagement.updateOrderItem}
                  onSelectProduct={itemManagement.selectProduct}
                  onSelectVariant={itemManagement.selectVariant}
                  disabled={isFormDisabled}
                />

                <div className="">
                  <div className="flex items-center justify-between gap-2 border-b border-line pb-2 px-3 py-2">
                  <div className="flex items-center gap-2">
                      <label className="text-[0.775rem] font-semibold text-slate-600 min-w-[100px]">
                        Giảm giá:
                      </label>
                      <div className="w-[200px]">
                        <CurrencyInput
                          value={discount}
                          onChange={(value) => updateField("discount", value)}
                          placeholder="0"
                          disabled={isFormDisabled}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[0.775rem] font-semibold text-slate-600 min-w-[100px]">
                        Số tiền COD:
                      </label>
                      <div className="w-[200px]">
                        <CurrencyInput
                          value={useWatch({ control: form.control, name: "codAmount", defaultValue: 0 })}
                          onChange={(value) => updateField("codAmount", value)}
                          placeholder="0"
                          disabled={isFormDisabled}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[0.775rem] font-semibold text-slate-600 min-w-[100px]">
                        Số tiền đã thanh toán:
                      </label>
                      <div className="w-[200px]">
                        <CurrencyInput
                          value={useWatch({ control: form.control, name: "paidAmount", defaultValue: 0 })}
                          onChange={(value) => updateField("paidAmount", value)}
                          placeholder="0"
                          disabled={isFormDisabled}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase text-primary font-semibold">
                        Tổng cộng:
                      </span>
                    </div>
                    <span className="text-lg font-bold text-primary">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="p-3 border-t border-line">
        <div className="flex items-center justify-end">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isSubmitting) return;
                onCancel?.()
              }}
              className="px-3 py-1.5 rounded border border-line text-[0.775rem] font-medium text-slate-600 hover:bg-slate-50 transition"
              disabled={isSubmitting}
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                if (isSubmitting || isFormDisabled) return;
                handleSubmit()
              }}
              disabled={isSubmitting || isFormDisabled}
              className="px-3 py-1.5 rounded bg-primary text-white text-[0.775rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isSubmitting
                ? "Đang lưu..."
                : orderFormData.isEditMode
                  ? "Cập nhật đơn"
                  : "Tạo đơn hàng"}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * Order form cho telesales
 */
const TelesaleOrderForm = memo(
  ({
    task,
    order,
    onSuccess,
    onCancel,
    availableProducts,
    readOnly = false,
    availableUsers,
  }: TelesaleOrderFormProps) => {
    // Chỉ gọi hook 1 lần ở đây để đảm bảo 1 form instance duy nhất
    const orderFormData = useTelesaleOrderForm({
      task,
      order,
      availableProducts,
      readOnly,
      onSuccess,
      onCancel,
    })

    const { form } = orderFormData

    return (
      <FormProvider {...form}>
        <TelesaleOrderFormContent
          task={task}
          order={order}
          availableProducts={availableProducts}
          readOnly={readOnly}
          onSuccess={onSuccess}
          onCancel={onCancel}
          availableUsers={availableUsers}
          orderFormData={orderFormData}
        />
      </FormProvider>
    )
  },
)

TelesaleOrderForm.displayName = "TelesaleOrderForm"

export default TelesaleOrderForm
