"use client"

import StatusIcon from "@/app/(private)/(management-layout)/accounts/components/facebook-channel/StatusIcon"
import { ChannelWebhookStatusEnum } from "@/features/channel/types/enums/channel-webhook-status.enum"
import type { ChannelSyncStatusEnum, FacebookPageWithStatus } from "@/features/facebook/types"
import { formatDate } from "@/lib/server"
import { getFacebookPictureUrl } from "@/lib/utils/facebook"
import clsx from "clsx"
import { LuCircleCheckBig as CircleCheckBig, LuCircleX as CircleX } from "react-icons/lu"
import Image from "next/image"
import { memo, SyntheticEvent, useCallback, useEffect, useMemo, useState } from "react"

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
}

type Props = {
  item: FacebookPageWithStatus
  accessKeys: string[]
  onDesiredChange: (id: string, next: boolean, baseline: boolean) => void
  baselineTick: number
  bulkChangeTick: number
  pendingChanges: Map<string, { next: boolean; baseline: boolean }>
  hasLongRunningSyncWarning?: boolean
  onCheckWebhook?: (
    channelId: number,
    pageId: string,
    pageName: string,
    accessToken: string,
  ) => void
}

const FacebookChannelItem = memo(
  function FacebookChannelItem({
    item,
    accessKeys,
    onDesiredChange,
    baselineTick,
    bulkChangeTick,
    pendingChanges,
    hasLongRunningSyncWarning,
    onCheckWebhook,
  }: Props) {
    const initial = useMemo(() => item.initialConnected ?? false, [item.initialConnected])
    const [baseline, setBaseline] = useState<boolean>(initial)
    const [isConnected, setIsConnected] = useState<boolean>(
      item.isConnected !== undefined ? !!Number(item.isConnected as any) : initial,
    )

    // Check if there are unsaved changes
    const hasChanges = isConnected !== baseline

    // (Ổn định hơn) Sync theo id + initial
    useEffect(() => {
      setBaseline(initial)
      setIsConnected(initial)
    }, [item.id, initial])

    // Commit baseline sau khi Apply
    useEffect(() => {
      setBaseline(isConnected)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [baselineTick])

    // Sync with pending changes from bulk operations (Connect All / Disconnect All)
    useEffect(() => {
      if (bulkChangeTick === 0) return // Skip initial render

      const pendingChange = pendingChanges.get(item.id)
      if (pendingChange) {
        setIsConnected(pendingChange.next)
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bulkChangeTick])

    const onToggle = useCallback(
      (e?: SyntheticEvent) => {
        if (e) e.stopPropagation() // KHÔNG preventDefault ở đây
        setIsConnected((prev) => {
          const next = !prev
          // defer để tránh "update cha trong lúc render con"
          queueMicrotask(() => onDesiredChange(item.id, next, baseline))
          return next
        })
      },
      [item.id, baseline, onDesiredChange],
    )

    const tasks: string[] | undefined = (item as any)?.tasks

    return (
      <tr className="hover:bg-slate-100 even:bg-slate-100">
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
                onChange={onToggle}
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

        {/* Tài khoản */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          <div className="flex items-center gap-3">
            <Image
              src={getFacebookPictureUrl(item.id)}
              alt={`${item.id} avatar`}
              width={32}
              height={32}
              className="min-w-[32px] max-h-[32px] rounded"
            />
            <div className="flex flex-col">
              <div className="font-medium line-clamp-1">{item.name}</div>
              <div className="flex items-center gap-2 text-[0.725rem] text-slate-500">
                <span>ID: {item.id}</span>
                {item.channelId && (
                  <>
                    <span className="text-gray-300">•</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        onCheckWebhook?.(item.channelId!, item.id, item.name, item.access_token!)
                      }}
                      className="text-primary hover:text-primary-dark hover:underline font-medium transition-colors"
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
                variant={
                  item.webhookStatus === ChannelWebhookStatusEnum.ACTIVE
                    ? "active"
                    : item.webhookStatus === ChannelWebhookStatusEnum.INACTIVE
                      ? "inactive"
                      : "failed"
                }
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
              {item.syncStatus === "SYNCING" ? (
                // SYNCING: Show RefreshCw with color based on warning
                <StatusIcon
                  variant="syncing"
                  isWarning={hasLongRunningSyncWarning}
                  label={
                    item.lastSyncedAt
                      ? `Đồng bộ lần cuối: ${formatDate(item.lastSyncedAt)}`
                      : hasLongRunningSyncWarning
                        ? `${TableSyncStatusLabel[item.syncStatus]} - Đang mất nhiều thời gian hơn bình thường`
                        : TableSyncStatusLabel[item.syncStatus]
                  }
                />
              ) : (
                // SUCCESS/FAILED: Show StatusIcon
                <StatusIcon
                  variant={item.syncStatus === "SUCCESS" ? "active" : "failed"}
                  label={
                    item.lastSyncedAt
                      ? `Đồng bộ lần cuối: ${formatDate(item.lastSyncedAt)}`
                      : item.syncStatus === "FAILED" && item.syncMessage
                        ? `${TableSyncStatusLabel[item.syncStatus]}: ${item.syncMessage}`
                        : TableSyncStatusLabel[item.syncStatus]
                  }
                />
              )}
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
              <p className="font-semibold text-[0.825rem] tracking-tight -mt-px line-clamp-1">
                {item.business.name}
              </p>
              <p className="mt-1 font-medium text-[0.725rem] text-slate-700">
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
  (prev, next) =>
    prev.item === next.item &&
    prev.baselineTick === next.baselineTick &&
    prev.bulkChangeTick === next.bulkChangeTick &&
    prev.hasLongRunningSyncWarning === next.hasLongRunningSyncWarning &&
    prev.onDesiredChange === next.onDesiredChange &&
    prev.accessKeys === next.accessKeys,
)

export default FacebookChannelItem
