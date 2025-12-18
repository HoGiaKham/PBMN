import React from "react"

interface ColumnIndexProps {
  index: number
}

function ColumnIndex({ index }: ColumnIndexProps) {
  return (
    <td className="px-2 py-2 border-b border-line text-center align-top">
      <div className="flex items-center justify-center gap-1 text-xs text-slate-500">
        <span>{index + 1}</span>
      </div>
    </td>
  )
}

export default React.memo(ColumnIndex)

