"use client"

import { OrderStatus } from "@/lib/shared/enums/order.enums"
import { memo, useMemo } from "react"
import { useFormContext } from "react-hook-form"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { IoWarningOutline } from "react-icons/io5"

/**
 * Form action buttons
 */
const FormActions = memo(() => {
  const {
    formState: { errors },
  } = useFormContext<OrderShipmentFormData>()
  const {
    onSubmit,
    onCancel,
    onResetToDefault,
    submitting,
    hasChanges,
    order,
  } = useOrderShipmentContext()

  const submitButtonText = useMemo(() => {
    if (submitting) return "Đang xử lý..."
    if (order?.currentShipment?.id) return "Cập nhật đơn hàng"
    return "Tạo đơn hàng"
  }, [submitting, order?.currentShipment?.id])

  // Chỉ cho phép cập nhật khi order status khác NEW
  const canUpdate = useMemo(() => {
    return order?.orderStatus && order.orderStatus !== OrderStatus.NEW
  }, [order?.orderStatus])

  // Count item errors
  const itemsWithErrors = errors.items ? Object.keys(errors.items).length : 0

  return (
    <div className="flex items-center justify-between border-t border-line p-3">
      {/* Left: Error Messages */}
      <div className="flex-1 mr-4">
        {itemsWithErrors > 0 && (
          <p className="text-xs text-red-600 font-medium">
            {itemsWithErrors} sản phẩm có lỗi - vui lòng kiểm tra các ô viền đỏ
          </p>
        )}
        {!canUpdate && order?.orderStatus === OrderStatus.NEW && (
          <div className="flex items-center gap-1.5">
            <IoWarningOutline className="relative h-4 w-4 shrink-0 text-amber-800" />
            <p className="text-[0.8rem] font-medium text-amber-800">
              Đơn hàng đang ở trạng thái mới. Vui lòng xác nhận đơn hàng trước khi tạo/cập nhật vận
              đơn.
            </p>
          </div>
        )}
      </div>

      {/* Right: Action Buttons */}
      <div className="flex items-center gap-2">
        {hasChanges && (
          <button
            type="button"
            className="px-3 py-1.5 rounded border border-orange-300 text-[0.775rem] font-medium text-orange-700 hover:bg-orange-50 transition"
            onClick={onResetToDefault}
            disabled={submitting}
          >
            Quay lại
          </button>
        )}
        <button
          type="button"
          className="px-3 py-1.5 rounded border border-line text-[0.775rem] font-medium text-slate-600 hover:bg-slate-50 transition"
          onClick={onCancel}
          disabled={submitting}
        >
          Đóng
        </button>
        <button
          type="button"
          className="px-3 py-1.5 rounded bg-primary text-white text-[0.775rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
          onClick={onSubmit}
          disabled={submitting || !canUpdate}
        >
          {submitButtonText}
        </button>
      </div>
    </div>
  )
})

FormActions.displayName = "FormActions"

export default FormActions
