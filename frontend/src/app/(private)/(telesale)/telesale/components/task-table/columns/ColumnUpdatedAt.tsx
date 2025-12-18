import React from "react"
import { formatDate } from "@/lib/server"

interface ColumnUpdatedAtProps {
  updatedAt: string
}

function ColumnUpdatedAt({ updatedAt }: ColumnUpdatedAtProps) {
  return (
    <td className="px-2 py-2 border-b border-r border-line align-top">
      <div className="text-[0.75rem] text-slate-700 tracking-tight">
        {formatDate(updatedAt, "HH:mm dd/MM/yyyy")}
      </div>
    </td>
  )
}

export default React.memo(ColumnUpdatedAt)

