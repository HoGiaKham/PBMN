"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import StatusBadge from "@/components/common/StatusBadge"
import {
  ChannelWebhookStatusEnum,
  ChannelWebhookStatusLabel,
} from "@/features/channel/types/enums/channel-webhook-status.enum"
import type { FacebookPageWithStatus } from "@/features/facebook/types"
import clsx from "clsx"
import { BellRing, CircleCheckBig, CircleX } from "lucide-react"
import Image from "next/image"
import { getFacebookPictureUrl } from "@/lib/utils/facebook"
import { memo, SyntheticEvent, useCallback, useEffect, useMemo, useState } from "react"

type Props = {
  item: FacebookPageWithStatus
  accessKeys: string[]
  onDesiredChange: (id: string, next: boolean, baseline: boolean) => void
  baselineTick: number
  onCheckWebhook?: (channelId: number, pageId: string, accessToken: string) => void
}

const FacebookChannelItem = memo(
  function FacebookChannelItem({
    item,
    accessKeys,
    onDesiredChange,
    baselineTick,
    onCheckWebhook,
  }: Props) {
    const initial = useMemo(() => item.initialConnected ?? false, [item.initialConnected])
    const [baseline, setBaseline] = useState<boolean>(initial)
    const [isConnected, setIsConnected] = useState<boolean>(
      item.isConnected !== undefined ? !!Number(item.isConnected as any) : initial,
    )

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
          <label
            className="relative inline-flex items-center cursor-pointer"
            onClick={(e) => e.stopPropagation()} // phòng khi ancestor có onClick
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
              )}
            />
            <div className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-all duration-300 peer-checked:translate-x-4 shadow" />
          </label>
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
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-gray-500">ID: {item.id}</div>
            </div>
          </div>
        </td>
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          <div className="flex items-center gap-2">
            {item.channelId && (
              <SingleIconButton
                variant="primary"
                icon={<BellRing size={15} />}
                onClick={() => onCheckWebhook?.(item.channelId!, item.id, item.access_token!)}
              />
            )}
            {item.webhookStatus && (
              <StatusBadge
                variant={
                  item.webhookStatus === ChannelWebhookStatusEnum.ACTIVE
                    ? "active"
                    : item.webhookStatus === ChannelWebhookStatusEnum.INACTIVE
                      ? "inactive"
                      : "failed"
                }
                label={ChannelWebhookStatusLabel[item.webhookStatus]}
              />
            )}
          </div>
        </td>
        {/* Doanh nghiệp */}
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          {item.business?.name ? (
            <div className="w-full">
              <p className="font-semibold text-[0.85rem] tracking-tight -mt-px">
                {item.business.name}
              </p>
              <p className="mt-1 font-medium text-xs">ID: {item.business.id}</p>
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
    prev.onDesiredChange === next.onDesiredChange &&
    prev.accessKeys === next.accessKeys,
)

export default FacebookChannelItem
