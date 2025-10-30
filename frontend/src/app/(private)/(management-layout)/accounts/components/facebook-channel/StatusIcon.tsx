import clsx from "clsx"
import {
  LuCircleCheck as CheckCircle,
  LuCircleX as XCircle,
  LuClock as Clock,
  LuTriangleAlert as AlertCircle,
  LuRefreshCw as RefreshCw,
} from "react-icons/lu"
import { memo, useState } from "react"
import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import { ChannelSyncStatusEnum } from "@/features/channel/types/enums/channel-sync-status.enum"

type StatusIconProps = {
  status?: ChannelWebhookStatusEnum | ChannelSyncStatusEnum
  isWarning?: boolean
  label: string
}

const StatusIcon = memo(function StatusIcon({
  status,
  isWarning = false,
  label,
}: StatusIconProps) {
  const [showTooltip, setShowTooltip] = useState(false)

  const getIconAndColor = () => {
    switch (status) {
      // Webhook Status
      case ChannelWebhookStatusEnum.ACTIVE:
      case ChannelSyncStatusEnum.SUCCESS:
        return {
          icon: <CheckCircle className="h-[18px] w-[18px]" />,
          color: "text-green-600",
        }

      case ChannelWebhookStatusEnum.INACTIVE:
        return {
          icon: <XCircle className="h-[18px] w-[18px]" />,
          color: "text-gray-400",
        }

      case ChannelSyncStatusEnum.PENDING:
        return {
          icon: <Clock className="h-[18px] w-[18px]" />,
          color: "text-blue-600",
        }

      case ChannelWebhookStatusEnum.ERROR:
      case ChannelSyncStatusEnum.FAILED:
        return {
          icon: <XCircle className="h-[18px] w-[18px]" />,
          color: "text-red-600",
        }

      case ChannelSyncStatusEnum.PARTIAL_ERROR:
        return {
          icon: <AlertCircle className="h-[18px] w-[18px]" />,
          color: "text-orange-600",
        }

      case ChannelSyncStatusEnum.SYNCING:
        return {
          icon: <RefreshCw className="h-[18px] w-[18px] animate-spin" />,
          color: isWarning ? "text-orange-600" : "text-blue-600",
        }

      case ChannelWebhookStatusEnum.UNKNOWN:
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
          <div className="bg-gray-900 text-white text-xs font-medium px-2.5 py-1.5 rounded shadow-lg whitespace-nowrap min-w-fit">
            {label} - {status}
          </div>
          {/* Arrow */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
            <div className="border-4 border-transparent border-t-gray-900" />
          </div>
        </div>
      )}
    </div>
  )
})

export default StatusIcon
