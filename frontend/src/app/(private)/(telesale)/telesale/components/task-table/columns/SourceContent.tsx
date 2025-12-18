import React from "react"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"

interface SourceContentProps {
  sourceType?: TelesalesTaskSourceType | null
  providerName?: string | null
  flowName?: string | null
}

function SourceContent({ sourceType, providerName, flowName }: SourceContentProps) {
  const isFacebookPage = sourceType === TelesalesTaskSourceType.FACEBOOK_PAGE

  if (!sourceType) {
    return <span className="text-xs text-gray-400">-</span>
  }

  return (
    <div>
      <div className="flex flex-col gap-1">
        {isFacebookPage && providerName && (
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
  )
}

export default React.memo(SourceContent)

