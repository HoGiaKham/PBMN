import clsx from "clsx"
import { RefreshCw } from "lucide-react"
import { useState } from "react"

type SyncStatusIconProps = {
  isWarning?: boolean
  label: string
}

export default function SyncStatusIcon({ isWarning = false, label }: SyncStatusIconProps) {
  const [showTooltip, setShowTooltip] = useState(false)

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <RefreshCw
        className={clsx(
          "h-[18px] w-[18px] animate-spin cursor-help",
          isWarning ? "text-orange-600" : "text-blue-600",
        )}
      />

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-none">
          <div className="bg-gray-900 text-white text-xs font-medium px-2.5 py-1.5 rounded shadow-lg whitespace-nowrap max-w-[200px]">
            {label}
          </div>
          {/* Arrow */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
            <div className="border-4 border-transparent border-t-gray-900" />
          </div>
        </div>
      )}
    </div>
  )
}

