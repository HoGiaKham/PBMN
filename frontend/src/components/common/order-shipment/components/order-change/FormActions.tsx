"use client"

import { memo, useMemo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"

/**
 * Form action buttons
 */
const FormActions = memo(() => {
  const { formState: { errors } } = useFormContext<OrderShipmentFormData>()
  const {
    onSubmit,
    onCancel,
    onCalculateFee,
    submitting,
    calculatingFee,
    selectedConfig,
    isCreateMode,
    isUpdateMode,
    order,
  } = useOrderShipmentContext()
  
  // Xác định text button dựa trên shipment status và order status
  const shipmentStatus = order?.currentShipment?.status
  const isDraftStatus = shipmentStatus === "draft"
  
  const submitButtonText = useMemo(() => {
    if (submitting) return "Đang xử lý..."
    if (isDraftStatus) return "Lưu vận đơn"
    if (isUpdateMode) return "Cập nhật vận đơn"
    return "Tạo vận đơn"
  }, [submitting, isDraftStatus, isUpdateMode])
  
  const sendButtonText = useMemo(() => {
    if (submitting) return "Đang gửi..."
    return "Gửi vận đơn"
  }, [submitting])

  // Count item errors
  const itemsWithErrors = errors.items ? Object.keys(errors.items).length : 0

  return (
    <div className="flex items-center justify-between border-t border-line p-4">
      {/* Left: Error Messages */}
      <div className="flex-1 mr-4">
        {itemsWithErrors > 0 && (
          <p className="text-xs text-red-600 font-medium">
            ⚠️ {itemsWithErrors} sản phẩm có lỗi - vui lòng kiểm tra các ô viền đỏ
          </p>
        )}
      </div>

      {/* Right: Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="rounded-[6px] border border-line px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-primary/40"
          onClick={onCancel}
          disabled={submitting || calculatingFee}
        >
          Đóng
        </button>
        <button
          type="button"
          className="rounded-[6px] border border-primary/30 bg-white px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={onCalculateFee}
          disabled={calculatingFee || !selectedConfig}
        >
          {calculatingFee ? "Đang tính..." : "Tính phí"}
        </button>
        <button
          type="button"
          className="rounded-[6px] bg-primary px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed min-w-[160px]"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitButtonText}
        </button>
      </div>
    </div>
  )
})

FormActions.displayName = "FormActions"

export default FormActions

