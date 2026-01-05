import React from "react"
import type { TelesalesTask, TelesalesTaskMessageMetadata } from "@/features/telesales/types"

interface ColumnMessageProps {
  task: TelesalesTask
}

function ColumnMessage({ task }: ColumnMessageProps) {
  const metadata = task.metadata as TelesalesTaskMessageMetadata | undefined
  const customerMessage = metadata?.text

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {customerMessage ? (
        <textarea
          readOnly
          value={customerMessage}
          className="custom-scrollbar w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-2 py-1.5 resize-none focus:outline-none custom-scrollbar"
          rows={2}
        />
      ) : (
        <span className="text-xs text-slate-400">Không có tin nhắn</span>
      )}
    </td>
  )
}

export default React.memo(ColumnMessage)

