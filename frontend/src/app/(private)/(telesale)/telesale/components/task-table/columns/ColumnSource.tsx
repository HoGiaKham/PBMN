import React from "react"
import SourceContent from "./SourceContent"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"

interface ColumnSourceProps {
  sourceType?: TelesalesTaskSourceType | null
  providerName?: string | null
  flowName?: string | null
}

function ColumnSource({ sourceType, providerName, flowName }: ColumnSourceProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      <SourceContent sourceType={sourceType} providerName={providerName} flowName={flowName} />
    </td>
  )
}

export default React.memo(ColumnSource)

