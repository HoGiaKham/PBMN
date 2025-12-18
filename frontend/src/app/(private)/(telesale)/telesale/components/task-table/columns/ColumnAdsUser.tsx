import React from "react"

interface ColumnAdsUserProps {
  fullName?: string | null
  username?: string | null
}

function ColumnAdsUser({ fullName, username }: ColumnAdsUserProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      <div className="text-[0.775rem] text-slate-700">
        {fullName || username || "-"}
      </div>
    </td>
  )
}

export default React.memo(ColumnAdsUser)

