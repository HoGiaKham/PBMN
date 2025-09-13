"use client"

import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { AdChannel } from "@/features/channel/types"
import { FacebookAdAccountWithStatus } from "@/features/facebook/types"
import clsx from "clsx"
import { CircleCheckBig, CircleX, MonitorCog } from "lucide-react"
import Image from "next/image"
import { useMemo } from "react"
import { AD_ACCOUNT_TASK_INFO } from "./FacebookAdChannelList"

type Props = {
  acc: FacebookAdAccountWithStatus & { adChannel?: AdChannel }
  accountAccessToken?: string
  onToggleConnect: (id: string) => void
  onOpenWorkflow: (adChannel: AdChannel) => void
}

export default function FacebookAdChannelItem({
  acc,
  accountAccessToken,
  onToggleConnect,
  onOpenWorkflow,
}: Props) {
  const avatarUrl = useMemo(
    () =>
      `https://graph.facebook.com/v23.0/${acc.owner}/picture?type=large&access_token=${accountAccessToken}`,
    [acc.owner, accountAccessToken],
  )

  return (
    <tr
      onClick={() => onToggleConnect(acc.id)}
      key={acc.id}
      className="font-medium hover:bg-slate-100 even:bg-slate-100"
    >
      <td className="px-3 py-2 text-center border-r border-b border-line">
        <div className="flex items-center justify-center">
          <ToggleSwitch checked={!!acc.isConnected} onChange={() => onToggleConnect(acc.id)} />
        </div>
      </td>
      <td className="px-3 py-2 border-r border-b border-line">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            if (acc.adChannel) onOpenWorkflow(acc.adChannel)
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
      <td className="px-3 py-2 border-r border-b border-line flex gap-3">
        <Image
          src={avatarUrl}
          alt={`${acc.business?.id} avatar`}
          width={42}
          height={42}
          className="min-w-[42px] max-h-[42px] rounded-df border border-line"
        />
        <div className="">
          <span className="font-bold text-[0.85rem]">{acc.name}</span>
          <p className="mt-1 font-medium text-xs text-slate-700">ID: {acc.id}</p>
        </div>
      </td>
      <td className="px-3 py-2 border-r border-b border-line">
        {getAccountStatusLabel(acc.account_status)}
      </td>
      <td className="px-3 py-2 border-r border-b border-line">
        {acc.business?.name ? (
          <div className="w-full">
            <p className="font-semibold text-[0.85rem] tracking-tight -mt-px">
              {acc.business?.name}
            </p>
            <p className="mt-1 font-medium text-xs">ID: {acc.business?.id}</p>
          </div>
        ) : (
          "-"
        )}
      </td>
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
                  <CircleCheckBig className="h-[18px] w-[18px] text-green-800" aria-hidden="true" />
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
}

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
