"use client"

import { ChannelSyncStatusEnum, ChannelWebhookStatusEnum } from "@/lib/shared/enums"
import type { FacebookPageWithStatus } from "@/features/channel/types"
import { formatDate } from "@/lib/server"
import { getFacebookPictureUrl } from "@/lib/constants"
import clsx from "clsx"
import RoleCheckbox from "../RoleCheckbox"
import {
  LuCircleCheckBig as CircleCheckBig,
  LuCircleX as CircleX,
  LuCircleCheck as CheckCircle,
  LuCircleX as XCircleIcon,
  LuClock as Clock,
  LuTriangleAlert as AlertCircle,
  LuRefreshCw as RefreshCw,
  LuMonitorCog as MonitorCog,
} from "react-icons/lu"
import Image from "next/image"
import { memo, useCallback, useState } from "react"
import type { SyntheticEvent } from "react"

// Label mapping riêng cho table list
const TableWebhookStatusLabel: Record<ChannelWebhookStatusEnum, string> = {
  [ChannelWebhookStatusEnum.ACTIVE]: "Webhook đang hoạt động",
  [ChannelWebhookStatusEnum.INACTIVE]: "Webhook chưa kích hoạt",
  [ChannelWebhookStatusEnum.ERROR]: "Webhook lỗi",
  [ChannelWebhookStatusEnum.UNKNOWN]: "Webhook không xác định",
}

const TableSyncStatusLabel: Record<ChannelSyncStatusEnum, string> = {
  NEVER_SYNCED: "Chưa đồng bộ",
  QUEUED: "Đang chờ trong hàng đợi",
  SYNCING: "Đang đồng bộ dữ liệu",
  SUCCESS: "Đồng bộ hoàn tất",
  FAILED: "Đồng bộ thất bại",
  PARTIAL_ERROR: "Đồng bộ một phần",
}

// Status Icon Component (moved from StatusIcon.tsx)
type FacebookChannelItemStatusIconProps = {
  status?: ChannelWebhookStatusEnum | ChannelSyncStatusEnum
  isWarning?: boolean
  label: string
}

const FacebookChannelItemStatusIcon = memo(function FacebookChannelItemStatusIcon({
  status,
  isWarning = false,
  label,
}: FacebookChannelItemStatusIconProps) {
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
          icon: <XCircleIcon className="h-[18px] w-[18px]" />,
          color: "text-gray-400",
        }

      case ChannelSyncStatusEnum.NEVER_SYNCED:
        return {
          icon: <Clock className="h-[18px] w-[18px]" />,
          color: "text-blue-600",
        }

      case ChannelSyncStatusEnum.QUEUED:
        return {
          icon: <Clock className="h-[18px] w-[18px]" />,
          color: "text-slate-500",
        }

      case ChannelWebhookStatusEnum.ERROR:
      case ChannelSyncStatusEnum.FAILED:
        return {
          icon: <XCircleIcon className="h-[18px] w-[18px]" />,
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
  item: FacebookPageWithStatus
  accessKeys: string[]
  pendingChange?: boolean // Giá trị pending từ parent (nếu user đã toggle)
  onToggle: (pageId: string) => void
  onCheckWebhook?: (
    channelId: string,
    pageId: string,
    pageName: string,
    accessToken: string,
  ) => void
  adOwnerSelectionEnabled?: boolean
  adOwnerSelected?: boolean
  adOwnerHasChanges?: boolean
  onAdOwnerSelectionChange?: (selected: boolean) => void
}

const FacebookChannelItem = memo<Props>(
  function FacebookChannelItem({
    item,
    accessKeys,
    pendingChange,
    onToggle,
    onCheckWebhook,
    adOwnerSelectionEnabled = false,
    adOwnerSelected = false,
    adOwnerHasChanges = false,
    onAdOwnerSelectionChange,
  }: Props) {
    // Determine current state: use pending change if exists, otherwise use item.isConnected
    const isConnected = pendingChange !== undefined ? pendingChange : (item.isConnected ?? false)

    // Has changes when pendingChange exists and is different from original
    const hasChanges = pendingChange !== undefined && pendingChange !== (item.isConnected ?? false)

    const handleToggle = useCallback(
      (e?: SyntheticEvent) => {
        if (e) e.stopPropagation()
        onToggle(item.id)
      },
      [item.id, onToggle],
    )

    const tasks: string[] | undefined = (item as any)?.tasks

    return (
      <tr className="group hover:bg-slate-200 even:bg-slate-50">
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

        {/* Hành động */}
        <td className="px-3 py-2 border-r border-b border-line min-w-[160px] max-w-[160px] w-[160px]">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (item.channelId && item.initialConnected && onCheckWebhook) {
                onCheckWebhook(item.channelId, item.id, item.name, item.access_token!)
              }
            }}
            disabled={!item.channelId || !item.initialConnected}
            className={clsx(
              "w-full inline-flex items-center justify-center gap-2 pl-2 pr-3 py-1.5 text-[0.775rem] tracking-tight rounded font-semibold border transition-all",
              "text-slate-700 border-line hover:border-primary hover:text-primary hover:bg-primary-bg",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-slate-700 disabled:hover:bg-transparent",
            )}
          >
            <MonitorCog size={15} />
            Cài đặt tài khoản
          </button>
        </td>

        {/* Tài khoản */}
        <td className="px-3 py-2 border-r border-b border-line align-middle min-w-[480px] max-w-[480px] w-[480px]">
          <div className="flex items-center gap-3">
            <Image
              src={getFacebookPictureUrl(item.id)}
              alt={`${item.id} avatar`}
              width={36}
              height={36}
              className="min-w-[36px] min-h-[36px] max-w-[36px] max-h-[36px] rounded"
            />
            <div className="flex flex-col">
              <div className="font-medium line-clamp-1 tracking-tight text-[0.775rem]">
                {item.name}
              </div>
              <div className="flex items-center gap-7 mt-0.5">
                <span className="text-[0.75rem] text-slate-500 font-medium tracking-tight">
                  ID: {item.id}
                </span>
              </div>
            </div>
          </div>
        </td>

        {/* Ad Owner Role */}
        <td className="px-3 py-2 text-center border-r border-b border-line align-middle">
          <div className="flex flex-col items-center gap-1">
            <RoleCheckbox
              enabled={adOwnerSelectionEnabled}
              selected={adOwnerSelected}
              hasChanges={adOwnerHasChanges}
              onChange={onAdOwnerSelectionChange}
              showCheckmarkWhenHasChanges={true}
              pendingColor="blue"
            />
          </div>
        </td>

        {/* Webhook Status */}
        <td className="px-2 py-2 border-r border-b border-line align-middle">
          {item.webhookStatus ? (
            <div className="flex justify-center">
              <FacebookChannelItemStatusIcon
                status={item.webhookStatus}
                label={TableWebhookStatusLabel[item.webhookStatus]}
              />
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="text-[0.75rem] text-slate-400">-</span>
            </div>
          )}
        </td>

        {/* Sync Status */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          {item.syncStatus && item.syncStatus !== ChannelSyncStatusEnum.NEVER_SYNCED ? (
            <div className="flex justify-center">
              <FacebookChannelItemStatusIcon
                status={item.syncStatus}
                label={
                  item.lastSyncedAt
                    ? `Đồng bộ lần cuối: ${formatDate(item.lastSyncedAt)}`
                    : TableSyncStatusLabel[item.syncStatus]
                }
              />
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="text-[0.75rem] text-slate-400">-</span>
            </div>
          )}
        </td>

        {/* Doanh nghiệp */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          {item.business?.name ? (
            <div className="w-full">
              <p className="font-medium text-[0.775rem] tracking-tight line-clamp-1">
                {item.business.name}
              </p>
              <p className="mt-1 font-medium text-[0.75rem] tracking-tight text-slate-500">
                ID: {item.business.id}
              </p>
            </div>
          ) : (
            <span className="text-[0.75rem] text-slate-400">-</span>
          )}
        </td>

        {/* Dataset */}
        <td className="px-3 py-2 border-r border-b border-line align-middle min-w-[220px] max-w-[220px] w-[220px]">
          {item.dataset?.data && item.dataset.data.length > 0 ? (
            <>
              {item.dataset.data.map((d) => (
                <div
                  key={d.id}
                  className="text-[0.775rem] font-medium flex flex-col gap-0.5 w-full overflow-hidden"
                >
                  <p className="text-[0.75rem] text-slate-700 truncate line-clamp-1" title={d.name}>{d.name}</p>
                  <p className="text-[0.75rem] text-slate-500 truncate line-clamp-1" title={d.id}>ID: {d.id}</p>
                </div>
              ))}
            </>
          ) : (
            <span className="text-[0.75rem] text-slate-400">-</span>
          )}
        </td>

        {/* Quyền truy cập */}
        {accessKeys.map((key) => {
          const has = Array.isArray(tasks) ? tasks.includes(key) : false
          return (
            <td key={key} className="border-b border-r border-line px-3 py-2">
              <div className="flex items-center justify-center">
                {has ? (
                  <CircleCheckBig className="h-[18px] w-[18px] text-green-800" aria-hidden="true" />
                ) : (
                  <CircleX className="h-[20px] w-[20px] text-red-600" aria-hidden="true" />
                )}
              </div>
            </td>
          )
        })}
      </tr>
    )
  },
  (prev, next) => {
    // Only re-render if these values change
    if (prev.item.id !== next.item.id) return false
    if (prev.item.isConnected !== next.item.isConnected) return false
    if (prev.item.webhookStatus !== next.item.webhookStatus) return false
    if (prev.item.syncStatus !== next.item.syncStatus) return false
    if (prev.pendingChange !== next.pendingChange) return false
    if (prev.adOwnerSelected !== next.adOwnerSelected) return false
    if (prev.adOwnerHasChanges !== next.adOwnerHasChanges) return false
    const prevIds = prev.item.dataset?.data?.map((d) => d.id).join(",") ?? ""
    const nextIds = next.item.dataset?.data?.map((d) => d.id).join(",") ?? ""
    if (prevIds !== nextIds) return false
    return true
  },
)

export default FacebookChannelItem
