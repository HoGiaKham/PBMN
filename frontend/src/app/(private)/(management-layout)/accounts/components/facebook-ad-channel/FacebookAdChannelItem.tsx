"use client"

import { AdChannel } from "@/features/channel/types"
import { FacebookAdAccountWithStatus } from "@/features/facebook/types"
import clsx from "clsx"
import {
  LuCircleCheckBig as CircleCheckBig,
  LuCircleX as CircleX,
  LuMonitorCog as MonitorCog,
} from "react-icons/lu"
import Image from "next/image"
import {
  getFacebookPictureUrl,
  getFacebookPictureUrlWithToken,
} from "@/lib/server/getFacebookPublic"
import React, { memo, useMemo, useState, useEffect, useCallback, SyntheticEvent } from "react"
import { AD_ACCOUNT_TASK_INFO } from "./FacebookAdChannelList"
import StatusBadge from "@/components/common/StatusBadge"
import {
  ChannelWebhookStatusEnum,
  ChannelWebhookStatusLabel,
} from "@/features/channel/types/enums/channel-webhook-status.enum"

type Props = {
  acc: FacebookAdAccountWithStatus
  accountAccessToken?: string
  onDesiredChange: (id: string, next: boolean, baseline: boolean) => void
  baselineTick: number
  onOpenWorkflow?: (adChannel: AdChannel) => void
}

const FacebookAdChannelItem = memo(
  function FacebookAdChannelItem({
    acc,
    accountAccessToken,
    onDesiredChange,
    baselineTick,
    onOpenWorkflow,
  }: Props) {
    // avatar url: fallback owner -> id
    const avatarUrl = useMemo(() => {
      const idForAvatar = acc.owner ?? acc.id
      return accountAccessToken
        ? getFacebookPictureUrlWithToken(idForAvatar, accountAccessToken)
        : getFacebookPictureUrl(idForAvatar)
    }, [acc.owner, acc.id, accountAccessToken])

    // local baseline state
    const initial = useMemo(() => acc.initialConnected ?? false, [acc.initialConnected])
    const [baseline, setBaseline] = useState<boolean>(initial)
    const [isConnected, setIsConnected] = useState<boolean>(
      acc.isConnected !== undefined ? !!Number(acc.isConnected as any) : initial,
    )

    // sync khi props thay đổi
    useEffect(() => {
      setBaseline(initial)
      setIsConnected(acc.isConnected !== undefined ? !!Number(acc.isConnected as any) : initial)
    }, [acc.id, initial, acc.isConnected])

    // commit baseline khi apply
    useEffect(() => {
      setBaseline(isConnected)
    }, [baselineTick]) // eslint-disable-line react-hooks/exhaustive-deps

    // toggle connect
    const onToggle = useCallback(
      (e?: SyntheticEvent) => {
        if (e) e.stopPropagation() // KHÔNG preventDefault ở đây
        setIsConnected((prev) => {
          const next = !prev
          // defer để tránh "update cha trong lúc render con"
          queueMicrotask(() => onDesiredChange(acc.id, next, baseline))
          return next
        })
      },
      [baseline, acc.id, onDesiredChange],
    )

    return (
      <tr className="font-medium hover:bg-slate-100 even:bg-slate-100">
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

        {/* Workflow */}
        <td className="px-3 py-2 border-r border-b border-line">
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
              "min-w-max inline-flex items-center gap-2 pl-2.5 pr-3 py-1.5 text-[0.825rem] rounded font-semibold border transition-all",
              "text-slate-700 border-line hover:border-primary hover:text-primary hover:bg-primary-bg",
              "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-slate-700 disabled:hover:bg-transparent",
            )}
          >
            <MonitorCog size={17} />
            Cài đặt tài khoản
          </button>
        </td>

        {/* Info */}
        <td className="px-3 py-2 border-r border-b border-line flex gap-3">
          <Image
            src={avatarUrl}
            alt={`${acc.business?.id} avatar`}
            width={42}
            height={42}
            className="min-w-[42px] max-h-[42px] rounded-df border border-line"
          />
          <div>
            <span className="font-bold text-[0.85rem]">{acc.name}</span>
            <p className="mt-1 font-medium text-xs text-slate-700">ID: {acc.id}</p>
          </div>
        </td>
        <td className="px-3 py-2 border-r border-b border-line align-middle">
          <div className="flex items-center gap-2">
            {acc.adChannel?.webhookStatus && (
              <StatusBadge
                variant={
                  acc.adChannel?.webhookStatus === ChannelWebhookStatusEnum.ACTIVE
                    ? "active"
                    : acc.adChannel?.webhookStatus === ChannelWebhookStatusEnum.INACTIVE
                      ? "inactive"
                      : "failed"
                }
                label={ChannelWebhookStatusLabel[acc.adChannel?.webhookStatus]}
              />
            )}
          </div>
        </td>
        {/* Status */}
        <td className="px-3 py-2 border-r border-b border-line">
          {getAccountStatusLabel(acc.account_status)}
        </td>

        {/* Business */}
        <td className="px-3 py-2 border-r border-b border-line">
          {acc.business?.name ? (
            <div>
              <p className="font-semibold text-[0.85rem] tracking-tight">{acc.business?.name}</p>
              <p className="mt-1 font-medium text-xs">ID: {acc.business?.id}</p>
            </div>
          ) : (
            "-"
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
  (prev, next) =>
    prev.acc === next.acc &&
    prev.baselineTick === next.baselineTick &&
    prev.onDesiredChange === next.onDesiredChange &&
    prev.onOpenWorkflow === next.onOpenWorkflow,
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
      className={`px-2.5 py-1 text-xs leading-none font-semibold rounded-full border ${statusInfo.color}`}
    >
      {statusInfo.label}
    </span>
  )
}
