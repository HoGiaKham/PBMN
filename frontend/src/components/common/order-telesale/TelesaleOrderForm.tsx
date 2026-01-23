"use client"

import { formatCurrency } from "@/lib/server"
import { memo } from "react"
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

          <div className="bg-white flex-1 min-h-[72vh] h-[72vh] max-h-[72vh] grid grid-cols-[2fr_3fr] gap-0">
            <div className="h-full flex flex-col overflow-hidden">
              <div className="h-full overflow-y-scroll custom-scrollbar">
                <div className="border-r border-line h-full">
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

            <div className="min-h-[72vh] h-[72vh] max-h-[72vh] flex flex-col border-l border-line">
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
