"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"

/**
 * Section để nhập ghi chú cho vận đơn
 */
const NotesSection = memo(() => {
  const { register, formState: { errors } } = useFormContext<OrderShipmentFormData>()

  return (
    <section className="p-4">
      <h6 className="mb-2 text-sm font-semibold text-slate-900">
        Ghi chú vận đơn
      </h6>
      <div className="space-y-1.5">
        <textarea
          {...register("note")}
          placeholder="Nhập ghi chú cho vận đơn (tùy chọn)"
          className="input-normal min-h-[100px] resize-y"
          rows={4}
        />
        {errors.note && (
          <p className="text-xs text-red-600">{errors.note.message}</p>
        )}
        <p className="text-xs text-slate-500">
          Ghi chú sẽ được gửi kèm cho đơn vị vận chuyển
        </p>
      </div>
    </section>
  )
})

NotesSection.displayName = "NotesSection"

export default NotesSection

