"use client"

import StatusIcon from "@/app/(private)/(management-layout)/accounts/components/facebook-channel/StatusIcon"
import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import type { FacebookPageWithStatus } from "@/features/channel/types"
import { ChannelSyncStatusEnum } from "@/features/channel/types/enums/channel-sync-status.enum"
import { formatDate } from "@/lib/server"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import clsx from "clsx"
import { LuCircleCheckBig as CircleCheckBig, LuCircleX as CircleX } from "react-icons/lu"
import Image from "next/image"
import { memo, SyntheticEvent, useCallback } from "react"

// Label mapping riêng cho table list
const TableWebhookStatusLabel: Record<ChannelWebhookStatusEnum, string> = {
  [ChannelWebhookStatusEnum.ACTIVE]: "Webhook đang hoạt động",
  [ChannelWebhookStatusEnum.INACTIVE]: "Webhook chưa kích hoạt",
  [ChannelWebhookStatusEnum.ERROR]: "Webhook lỗi",
  [ChannelWebhookStatusEnum.UNKNOWN]: "Webhook không xác định",
}

const TableSyncStatusLabel: Record<ChannelSyncStatusEnum, string> = {
  PENDING: "Chờ đồng bộ",
  SYNCING: "Đang đồng bộ dữ liệu",
  SUCCESS: "Đồng bộ hoàn tất",
  FAILED: "Đồng bộ thất bại",
  PARTIAL_ERROR: "Đồng bộ một phần",
}

type Props = {
  item: FacebookPageWithStatus
  accessKeys: string[]
  index?: number
  pendingChange?: boolean // Giá trị pending từ parent (nếu user đã toggle)
  onToggle: (pageId: string) => void
  hasLongRunningSyncWarning?: boolean
  onCheckWebhook?: (
    channelId: number,
    pageId: string,
    pageName: string,
    accessToken: string,
  ) => void
}

const FacebookChannelItem = memo<Props>(
  function FacebookChannelItem({
    item,
    accessKeys,
    index,
    pendingChange,
    onToggle,
    hasLongRunningSyncWarning,
    onCheckWebhook,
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

        {/* STT */}
        <td className="px-3 py-2 text-center border-r border-b border-line align-middle">
          {typeof index === "number" ? index + 1 : "-"}
        </td>

        {/* Tài khoản */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          <div className="flex items-center gap-3">
            <Image
              src={getFacebookPictureUrl(item.id)}
              alt={`${item.id} avatar`}
              width={36}
              height={36}
              className="min-w-[36px] max-h-[36px] rounded"
            />
            <div className="flex flex-col">
              <div className="font-medium line-clamp-1 tracking-tight text-[0.825rem]">
                {item.name}
              </div>
              <div className="flex items-center gap-7 mt-0.5">
                <span className="text-[0.7rem] text-slate-500 font-medium tracking-tight">
                  ID: {item.id}
                </span>
                {item.channelId && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onCheckWebhook?.(item.channelId!, item.id, item.name, item.access_token!)
                      }}
                      className="text-[0.75rem] group-hover:opacity-100 opacity-0 text-primary hover:text-primary-dark hover:underline font-medium transition-colors"
                    >
                      Cài đặt
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </td>

        {/* Webhook Status */}
        <td className="px-2 py-2 border-r border-b border-line align-middle">
          {item.webhookStatus ? (
            <div className="flex justify-center">
              <StatusIcon
                status={item.webhookStatus}
                label={TableWebhookStatusLabel[item.webhookStatus]}
              />
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="text-xs text-gray-400">-</span>
            </div>
          )}
        </td>

        {/* Sync Status */}
        <td className="px-2 py-2 border-r border-b border-line align-middle">
          {item.syncStatus && item.syncStatus !== "PENDING" ? (
            <div className="flex justify-center">
              <StatusIcon
                status={item.syncStatus}
                isWarning={hasLongRunningSyncWarning}
                label={
                  item.lastSyncedAt
                    ? `Đồng bộ lần cuối: ${formatDate(item.lastSyncedAt)}`
                    : hasLongRunningSyncWarning && item.syncStatus === "SYNCING"
                      ? `${TableSyncStatusLabel[item.syncStatus]} - Đang mất nhiều thời gian hơn bình thường`
                      : TableSyncStatusLabel[item.syncStatus]
                }
              />
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="text-xs text-gray-400">-</span>
            </div>
          )}
        </td>
        {/* Doanh nghiệp */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          {item.business?.name ? (
            <div className="w-full">
              <p className="font-medium text-[0.775rem] line-clamp-1">{item.business.name}</p>
              <p className="mt-1 font-medium text-[0.7rem] text-slate-600">
                ID: {item.business.id}
              </p>
            </div>
          ) : (
            <span className="text-sm">-</span>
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
    if (prev.hasLongRunningSyncWarning !== next.hasLongRunningSyncWarning) return false
    return true
  },
)

export default FacebookChannelItem
