"use client"

import { getPaymentMethodLabel, getPaymentStatusLabel } from "@/lib/shared/enums/order.enums"
import { formatCurrency } from "@/lib/server/formatCurrency"
import { memo, useState, useCallback } from "react"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { createInternalNote, updateOrderPayment } from "@/features/orders/services/order.service"
import { showToast } from "@/components/common/ToastMessage"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { CurrencyInputVi } from "@/components/common/form/NumberInput"
import { LuSave, LuLoader } from "react-icons/lu"

/**
 * Section hiển thị thông tin tổng quan của order
 */
const OrderSummarySection = memo(() => {
  const { order } = useOrderShipmentContext()
  const queryClient = useQueryClient()
  const [noteContent, setNoteContent] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [totalAmount, setTotalAmount] = useState<number | null>(null)
  const [isSavingTotal, setIsSavingTotal] = useState(false)

  const handleAddNote = useCallback(async () => {
    if (!order || !noteContent.trim()) return

    setIsSubmitting(true)
    try {
      await createInternalNote(order.id, noteContent.trim())
      setNoteContent("")
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã thêm ghi chú nội bộ",
      })
      // Invalidate và refetch order detail
      await queryClient.invalidateQueries({
        queryKey: ["orders", order.id, "detail"],
      })
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error?.message || "Không thể thêm ghi chú",
      })
    } finally {
      setIsSubmitting(false)
    }
  }, [order, noteContent, queryClient])

  const handleSaveTotalAmount = useCallback(async () => {
    if (!order || totalAmount === null) return

    setIsSavingTotal(true)
    try {
      await updateOrderPayment(order.id, totalAmount)
      setTotalAmount(null)
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã cập nhật tổng tiền đơn hàng",
      })
      // Invalidate và refetch order detail
      await queryClient.invalidateQueries({
        queryKey: ["order", order.id],
      })
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error?.message || "Không thể cập nhật tổng tiền",
      })
    } finally {
      setIsSavingTotal(false)
    }
  }, [order, totalAmount, queryClient])

  if (!order) return null

  return (
    <section className="p-4">
      <h6 className="mb-3 text-sm font-semibold text-slate-900">Thông tin đơn hàng</h6>

      <div className="space-y-3">
        {/* Financial Info */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[0.775rem] text-slate-600">Tạm tính:</span>
            <span className="text-slate-900">{formatCurrency(order.subtotal)}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-[0.775rem] text-slate-600">Giảm giá:</span>
            <span className="text-red-600">-{formatCurrency(order.discount)}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-[0.775rem] text-slate-600">Phí vận chuyển:</span>
            <span className="text-slate-900">{formatCurrency(order.shippingFee)}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-[0.775rem] text-slate-600">Thuế:</span>
            <span className="text-slate-900">{formatCurrency(order.tax)}</span>
          </div>

          <div className="flex items-center justify-between text-sm font-semibold pt-2 border-t border-slate-200">
            <span className="text-slate-900 min-w-max">Tổng cộng:</span>
            <div className="flex items-center gap-2">
              <CurrencyInputVi
                value={totalAmount ?? order.totalAmount}
                onChange={(value) => setTotalAmount(value)}
                className="w-32 !text-xs text-right"
                containerClassName="!mb-0"
              />
              <button
                type="button"
                onClick={handleSaveTotalAmount}
                disabled={totalAmount === null || totalAmount === order.totalAmount || isSavingTotal}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-white bg-primary hover:bg-primary/90 disabled:bg-gray-300 disabled:cursor-not-allowed rounded"
              >
                {isSavingTotal ? (
                  <>
                    <LuLoader className="animate-spin" size={14} />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <LuSave size={14} />
                    <span>Lưu</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Thông tin thanh toán */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-[0.775rem] text-slate-600">Thanh toán:</span>
          <span className="text-slate-900">{order.paymentStatus ? getPaymentStatusLabel(order.paymentStatus) : "-"}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-[0.775rem] text-slate-600">Phương thức:</span>
          <span className="text-slate-900">{order.paymentMethod ? getPaymentMethodLabel(order.paymentMethod) : "-"}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-[0.775rem] text-slate-600">Số tiền COD:</span>
          <span className="text-green-600 font-semibold">{formatCurrency(order.codAmount)}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-[0.775rem] text-slate-600">Đã thanh toán:</span>
          <span className="text-green-600 font-semibold">{formatCurrency(order.paidAmount)}</span>
        </div>

        {/* Notes */}
        {order.customerNote && (
          <div className="flex items-start gap-2">
            <span className="text-[0.775rem] font-semibold text-slate-600 shrink-0 min-w-[140px]">
              Ghi chú khách hàng:
            </span>
            <p className="text-[0.775rem] text-slate-900">{order.customerNote}</p>
          </div>
        )}

        {/* Internal Notes */}
        <div className="border-t border-slate-200 my-2" />
        <div className="space-y-2">
          <h6 className="text-[0.775rem] font-semibold text-slate-900">Ghi chú nội bộ</h6>

          {/* List of internal notes */}
          {order.internalNotes && order.internalNotes.length > 0 ? (
            <div className="space-y-2 max-h-[200px] overflow-y-auto custom-scrollbar">
              {order.internalNotes.map((note, index) => (
                <div
                  key={index}
                  className="p-2 bg-slate-50 rounded border border-slate-200 text-[0.75rem]"
                >
                  <p className="text-slate-900 mb-1">{note.content}</p>
                  <div className="flex items-center gap-2 text-slate-500 text-[0.7rem]">
                    <span>{note.fullName || note.username || "Người dùng"}</span>
                    <span>•</span>
                    <span>{format(new Date(note.createdAt), "dd/MM/yyyy HH:mm")}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[0.75rem] text-slate-500 italic">Chưa có ghi chú nào</p>
          )}

          {/* Add new note form */}
          <div className="space-y-1.5 pt-2">
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Nhập ghi chú nội bộ..."
              className="input-normal min-h-[80px] resize-y text-[0.75rem]"
              rows={3}
              disabled={isSubmitting}
            />
            <button
              type="button"
              onClick={handleAddNote}
              disabled={!noteContent.trim() || isSubmitting}
              className="px-3 py-1.5 rounded bg-primary text-white text-[0.75rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isSubmitting ? "Đang thêm..." : "Thêm ghi chú"}
            </button>
          </div>
        </div>

        {/* Cancel reason if cancelled */}
        {order.cancelReason && (
          <>
            <div className="border-t border-slate-200 my-2" />
            <div className="space-y-1">
              <span className="text-xs font-semibold text-red-600">Lý do hủy:</span>
              <p className="text-sm text-slate-900 bg-red-50 p-2 rounded border border-red-200">
                {order.cancelReason}
              </p>
            </div>
          </>
        )}
      </div>
    </section>
  )
})

OrderSummarySection.displayName = "OrderSummarySection"

export default OrderSummarySection
