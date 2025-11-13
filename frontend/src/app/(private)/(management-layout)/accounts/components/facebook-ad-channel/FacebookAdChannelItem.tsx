"use client"

import { AdChannel } from "@/features/channel/types"
import { ChannelWebhookStatusEnum } from "@/lib/shared/enums"
import { CHANNEL_WEBHOOK_STATUS_LABELS } from "@/lib/shared/options"
import { FacebookAdAccountWithStatus } from "@/features/facebook/types"
import {
  getFacebookPictureUrl,
  getFacebookPictureUrlWithToken,
} from "@/lib/server/getFacebookPublic"
import clsx from "clsx"
import Image from "next/image"
import { memo, SyntheticEvent, useCallback, useMemo, useState } from "react"
import {
  LuCircleCheck as CheckCircle,
  LuCircleCheckBig as CircleCheckBig,
  LuCircleX as CircleX,
  LuMonitorCog as MonitorCog,
  LuCircleX as XCircleIcon
} from "react-icons/lu"
import { AD_ACCOUNT_TASK_INFO } from "./FacebookAdChannelList"

// Status Icon Component (similar to FacebookChannelItem)
type FacebookAdChannelItemStatusIconProps = {
  status?: ChannelWebhookStatusEnum
  label: string
}

const FacebookAdChannelItemStatusIcon = memo(function FacebookAdChannelItemStatusIcon({
  status,
  label,
}: FacebookAdChannelItemStatusIconProps) {
  const [showTooltip, setShowTooltip] = useState(false)

  const getIconAndColor = () => {
    switch (status) {
      case ChannelWebhookStatusEnum.ACTIVE:
        return {
          icon: <CheckCircle className="h-[18px] w-[18px]" />,
          color: "text-green-600",
        }

      case ChannelWebhookStatusEnum.INACTIVE:
        return {
          icon: <XCircleIcon className="h-[18px] w-[18px]" />,
          color: "text-gray-400",
        }

      case ChannelWebhookStatusEnum.ERROR:
        return {
          icon: <XCircleIcon className="h-[18px] w-[18px]" />,
          color: "text-red-600",
        }

      case ChannelWebhookStatusEnum.UNKNOWN:
      default:
        return {
          icon: <XCircleIcon className="h-[18px] w-[18px]" />,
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

type Props = {
  acc: FacebookAdAccountWithStatus
  accountAccessToken?: string
  pendingChange?: boolean // Giá trị pending từ parent (nếu user đã toggle)
  onToggle: (adAccountId: string) => void
  onOpenWorkflow?: (adChannel: AdChannel) => void
  costSelectionEnabled?: boolean
  costSelected?: boolean
  costHasChanges?: boolean
  onCostSelectionChange?: (selected: boolean) => void
}

const FacebookAdChannelItem = memo(
  function FacebookAdChannelItem({
    acc,
    accountAccessToken,
    pendingChange,
    onToggle,
    onOpenWorkflow,
    costSelectionEnabled = false,
    costSelected = false,
    costHasChanges = false,
    onCostSelectionChange,
  }: Props) {
    // avatar url: fallback owner -> id
    const avatarUrl = useMemo(() => {
      const idForAvatar = acc.owner ?? acc.id
      return accountAccessToken
        ? getFacebookPictureUrlWithToken(idForAvatar, accountAccessToken)
        : getFacebookPictureUrl(idForAvatar)
    }, [acc.owner, acc.id, accountAccessToken])

    // Determine current state: use pending change if exists, otherwise use acc.isConnected
    const isConnected = pendingChange !== undefined ? pendingChange : (acc.isConnected ?? false)

    // Has changes when pendingChange exists and is different from original
    const hasChanges = pendingChange !== undefined && pendingChange !== (acc.isConnected ?? false)

    const handleToggle = useCallback(
      (e?: SyntheticEvent) => {
        if (e) e.stopPropagation()
        onToggle(acc.id)
      },
      [acc.id, onToggle],
    )

    return (
      <tr className="group hover:bg-slate-100 even:bg-slate-100">
        {/* Toggle */}
        <td className="px-3 py-2 text-center border-r border-b border-line">
          <div className="flex flex-col items-center gap-1">
            <label
              className="relative inline-flex items-center cursor-pointer"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="checkbox"
                checked={isConnected}
                onChange={handleToggle}
                className="sr-only peer"
              />
              <div
                className={clsx(
                  "w-9 h-5 bg-gray-300 rounded-full peer",
                  "peer-checked:bg-primary transition-colors duration-300",
                  "peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50",
                  hasChanges && "ring-2 ring-orange-300",
                )}
              />
              <div className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-all duration-300 peer-checked:translate-x-4 shadow" />
            </label>
          </div>
        </td>

        {/* Actions */}
        <td className="px-3 py-2 border-r border-b border-line min-w-[180px] max-w-[180px] w-[180px]">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (acc.adChannel && onOpenWorkflow)
                onOpenWorkflow({ ...acc.adChannel, adProviderName: acc.name })
            }}
            disabled={!acc.adChannel || !acc.initialConnected}
            className={clsx(
              "w-full inline-flex items-center justify-center gap-2 pl-2.5 pr-3 py-1.5 text-[0.825rem] rounded font-semibold border transition-all",
              "text-slate-700 border-line hover:border-primary hover:text-primary hover:bg-primary-bg",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-slate-700 disabled:hover:bg-transparent",
            )}
          >
            <MonitorCog size={17} />
            Cài đặt tài khoản
          </button>
        </td>

        {/* Info */}
        <td className="px-3 py-2 border-r border-b border-line align-middle min-w-[480px] max-w-[480px] w-[480px]">
          <div className="flex items-center gap-3">
            <Image
              src={avatarUrl}
              alt={`${acc.id} avatar`}
              width={36}
              height={36}
              className="min-w-[36px] max-h-[36px] rounded"
            />
            <div className="flex flex-col">
              <div className="font-medium line-clamp-1 tracking-tight text-[0.825rem]">
                {acc.name}
              </div>
              <div className="flex items-center gap-7 mt-0.5">
                <span className="text-[0.7rem] text-slate-500 font-medium tracking-tight">
                  ID: {acc.id}
                </span>
              </div>
            </div>
          </div>
        </td>

        {/* Cost Ownership */}
        <td className="px-3 py-2 text-center border-r border-b border-line align-middle">
          <div className="flex flex-col items-center gap-1">
            <label
              className={clsx(
                "relative inline-flex items-center justify-center rounded-md transition-all duration-150",
                costSelectionEnabled
                  ? "cursor-pointer hover:scale-105 active:scale-95"
                  : "cursor-not-allowed opacity-60",
              )}
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="checkbox"
                className="sr-only"
                disabled={!costSelectionEnabled}
                checked={costSelectionEnabled ? costSelected : false}
                onChange={(event) => {
                  if (!costSelectionEnabled || !onCostSelectionChange) return
                  onCostSelectionChange(event.target.checked)
                }}
              />
              <span
                className={clsx(
                  "flex h-5 w-5 items-center justify-center rounded border transition-all duration-150",
                  // 🔽 Logic màu 3 trạng thái
                  costSelectionEnabled
                    ? costHasChanges
                      ? "border-blue-800 bg-blue-800 text-white" // ✅ vừa thay đổi nhưng chưa lưu → primary
                      : costSelected
                        ? "border-green-800 bg-green-800 text-white" // ✅ đã áp dụng → xanh lá đậm
                        : "border-slate-300 bg-white hover:border-primary" // ⚪ chưa chọn
                    : "border-slate-200 bg-slate-100",
                )}
              >
                {(costSelectionEnabled && (costSelected || costHasChanges)) && (
                  <svg
                    className="h-4 w-4 text-white" // ⬆️ to hơn một chút, rõ ràng
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </span>
            </label>

            <span
              className={clsx(
                "text-[0.725rem] font-medium transition-colors duration-150 select-none",
                costHasChanges
                  ? "text-blue-800"
                  : costSelected
                    ? "text-green-800"
                    : "text-slate-400",
              )}
            >
              {costHasChanges
                ? costSelected
                  ? "Sẽ áp dụng"
                  : "Sẽ gỡ bỏ"
                : costSelected
                  ? "Đã áp dụng"
                  : "Chưa áp dụng"}
            </span>
          </div>
        </td>

        {/* Webhook Status */}
        <td className="px-2 py-2 border-r border-b border-line align-middle">
          {acc.adChannel?.webhookStatus ? (
            <div className="flex justify-center">
              <FacebookAdChannelItemStatusIcon
                status={acc.adChannel.webhookStatus}
                label={
                  CHANNEL_WEBHOOK_STATUS_LABELS[
                    acc.adChannel.webhookStatus ?? ChannelWebhookStatusEnum.UNKNOWN
                  ]
                }
              />
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="text-xs text-gray-400">-</span>
            </div>
          )}
        </td>

        {/* Status */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          <div className="flex justify-center">
            {getAccountStatusLabel(acc.account_status)}
          </div>
        </td>

        {/* Business */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          {acc.business?.name ? (
            <div className="w-full">
              <p className="font-medium text-[0.775rem] tracking-tight line-clamp-1">{acc.business.name}</p>
              <p className="mt-1 font-medium text-[0.7rem] tracking-tight text-slate-600">
                ID: {acc.business.id}
              </p>
            </div>
          ) : (
            <span className="text-sm">-</span>
          )}
        </td>

        {/* Tasks */}
        {(Object.keys(AD_ACCOUNT_TASK_INFO) as Array<keyof typeof AD_ACCOUNT_TASK_INFO>).map(
          (taskKey) => {
            const has = acc?.user_tasks?.includes(taskKey)
            const label = AD_ACCOUNT_TASK_INFO[taskKey].label
            return (
              <td
                key={taskKey}
                className="border-b border-r border-line px-3 py-2"
                title={`${label}: ${has ? "Đã cấp" : "Chưa cấp"}`}
              >
                <div className="flex items-center justify-center">
                  {has ? (
                    <CircleCheckBig
                      className="h-[18px] w-[18px] text-green-800"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleX className="h-[20px] w-[20px] text-red-600" aria-hidden="true" />
                  )}
                </div>
              </td>
            )
          },
        )}
      </tr>
    )
  },
  (prev, next) => {
    // Only re-render if these values change
    if (prev.acc.id !== next.acc.id) return false
    if (prev.acc.isConnected !== next.acc.isConnected) return false
    if (prev.pendingChange !== next.pendingChange) return false
    if (prev.onToggle !== next.onToggle) return false
    if (prev.onOpenWorkflow !== next.onOpenWorkflow) return false
    if (prev.costSelected !== next.costSelected) return false
    if (prev.costHasChanges !== next.costHasChanges) return false
    if (prev.costSelectionEnabled !== next.costSelectionEnabled) return false
    if (prev.onCostSelectionChange !== next.onCostSelectionChange) return false
    return true
  },
)

export default FacebookAdChannelItem

function getAccountStatusLabel(status: number) {
  const map: Record<number, { label: string; color: string }> = {
    1: { label: "Hoạt động", color: "bg-green-100 text-green-900 border-green-900" },
    2: { label: "Bị vô hiệu hóa", color: "bg-red-100 text-red-900 border-red-900" },
    3: { label: "Chưa thanh toán", color: "bg-yellow-100 text-yellow-900 border-yellow-900" },
    7: { label: "Chờ phê duyệt", color: "bg-blue-100 text-blue-900 border-blue-900" },
    101: { label: "Đã đóng", color: "bg-gray-100 text-gray-900 border-gray-900" },
  }

  const statusInfo = map[status] || {
    label: "Không xác định",
    color: "bg-gray-100 text-gray-500 border-gray-300",
  }

  return (
    <span
      className={`px-2 py-1 text-xs leading-none font-semibold rounded-full border ${statusInfo.color}`}
    >
      {statusInfo.label}
    </span>
  )
}
