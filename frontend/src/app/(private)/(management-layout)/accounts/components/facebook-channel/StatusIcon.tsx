import clsx from "clsx"
import { CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react"
import { useState } from "react"

type StatusIconProps = {
  variant?: "active" | "inactive" | "pending" | "failed"
  label: string
}

export default function StatusIcon({ variant = "inactive", label }: StatusIconProps) {
  const [showTooltip, setShowTooltip] = useState(false)

  const getIconAndColor = () => {
    switch (variant) {
      case "active":
        return {
          icon: <CheckCircle className="h-[18px] w-[18px]" />,
          color: "text-green-600",
        }
      case "inactive":
        return {
          icon: <XCircle className="h-[18px] w-[18px]" />,
          color: "text-gray-400",
        }
      case "pending":
        return {
          icon: <Clock className="h-[18px] w-[18px]" />,
          color: "text-blue-600",
        }
      case "failed":
        return {
          icon: <AlertCircle className="h-[18px] w-[18px]" />,
          color: "text-red-600",
        }
      default:
        return {
          icon: <XCircle className="h-[18px] w-[18px]" />,
          color: "text-gray-400",
        }
    }
  }

  const { icon, color } = getIconAndColor()

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      <span className={clsx("flex items-center cursor-help", color)}>{icon}</span>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-none">
          <div className="bg-gray-900 text-white text-xs font-medium px-2.5 py-1.5 rounded shadow-lg whitespace-nowrap">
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

