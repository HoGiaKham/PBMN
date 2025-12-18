import React from "react"
import { formatDate } from "@/lib/server"

interface ColumnCreatedAtProps {
  createdAt: string
}

function ColumnCreatedAt({ createdAt }: ColumnCreatedAtProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      <div className="text-[0.75rem] text-slate-700 tracking-tight">
        {formatDate(createdAt, "HH:mm dd/MM/yyyy")}
      </div>
    </td>
  )
}

export default React.memo(ColumnCreatedAt)

