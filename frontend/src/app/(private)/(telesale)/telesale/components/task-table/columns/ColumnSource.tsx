import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import React from "react"

interface ColumnSourceProps {
  sourceType?: TelesalesTaskSourceType | null
  providerName?: string | null
  flowName?: string | null
}

function ColumnSource({ sourceType, providerName, flowName }: ColumnSourceProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {sourceType ?
        <div>
          <div className="flex flex-col gap-1">
            {providerName && (
              <div className="flex items-center gap-2">
                <span
                  className="text-[0.75rem] tracking-tight font-semibold text-slate-800 line-clamp-1"
                  title={providerName}
                >
                  {providerName}
                </span>
              </div>
            )}
            {flowName && (
              <p className="text-[0.75rem] text-slate-500 line-clamp-1 italic">Nguồn: {flowName}</p>
            )}
          </div>
        </div>
        : (
          <span className="text-xs text-gray-400">-</span>
        )
      }
    </td>
  )
}

export default React.memo(ColumnSource)

