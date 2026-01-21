"use client"

import { memo } from "react"
import type { OrderShipment } from "@/features/orders"

interface NotesSectionProps {
  shipment: OrderShipment | null | undefined
}

/**
 * Section hiển thị ghi chú cho vận đơn (read-only)
 */
const NotesSection = memo(({ shipment }: NotesSectionProps) => {
  const note = shipment?.notes || ""

  return (
    <section className="p-4">
      <h6 className="mb-2 text-sm font-semibold text-slate-900">Ghi chú vận đơn</h6>
      <div className="space-y-1.5">
        <textarea
          value={note}
          placeholder="Chưa có ghi chú"
          className="input-normal min-h-[100px] resize-y bg-slate-100 cursor-not-allowed"
          rows={4}
          disabled
          readOnly
        />
        <p className="text-xs text-slate-500">Ghi chú đã được gửi kèm cho đơn vị vận chuyển</p>
      </div>
    </section>
  )
})

NotesSection.displayName = "NotesSection"

export default NotesSection
