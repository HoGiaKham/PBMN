'use client'

import React from 'react'
import clsx from 'clsx'
import { CircleCheckBig, CircleX } from 'lucide-react'
import type { FacebookPageWithStatus } from '@/features/facebook/types'

type Props = {
  item: FacebookPageWithStatus
  accessKeys: string[]
  onDesiredChange: (id: string, next: boolean, baseline: boolean) => void
  baselineTick: number // tăng sau khi Apply để item commit baseline
}

const FacebookChannelItem = React.memo(
  function FacebookChannelItem({ item, accessKeys, onDesiredChange, baselineTick }: Props) {
    const initial = React.useMemo(() => item.initialConnected ?? false, [item.initialConnected])
    // baseline = “mốc ban đầu” để tính diff cục bộ cho item
    const [baseline, setBaseline] = React.useState<boolean>(initial)
    const [isConnected, setIsConnected] = React.useState<boolean>(
      item.isConnected !== undefined ? !!Number(item.isConnected as any) : initial,
    )

    // Khi dữ liệu server đổi (id/initial đổi), sync lại local state
    React.useEffect(() => {
      setBaseline(initial)
      setIsConnected(item.isConnected !== undefined ? !!Number(item.isConnected as any) : initial)
    }, [item.id, initial, item.isConnected])

    // Sau khi Apply thành công, parent tăng baselineTick -> commit baseline = current
    React.useEffect(() => {
      setBaseline(isConnected)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [baselineTick])

    const onToggle = React.useCallback(
      (e?: React.SyntheticEvent) => {
        if (e) e.stopPropagation()
        const next = !isConnected
        setIsConnected(next) // UI phản hồi ngay
        onDesiredChange(item.id, next, baseline) // báo về parent để cập nhật overrides
      },
      [isConnected, item.id, baseline, onDesiredChange],
    )

    const tasks: string[] | undefined = (item as any)?.tasks

    return (
      <tr className="hover:bg-slate-100 even:bg-slate-100">
        {/* Toggle */}
        <td className="px-4 py-2.5 text-center border-r border-b border-line">
          <label
            className="relative inline-flex items-center cursor-pointer mt-1"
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
                'w-9 h-5 bg-gray-300 rounded-full peer',
                'peer-checked:bg-primary transition-colors duration-300',
                'peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50',
              )}
            />
            <div className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-all duration-300 peer-checked:translate-x-4 shadow" />
          </label>
        </td>

        {/* Tài khoản */}
        <td className="px-4 py-2.5 border-r border-b border-line align-middle">
          <div className="flex items-center gap-3">
            {item.picture?.data?.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt={item.name} src={item.picture.data.url} className="w-8 h-8 rounded" />
            ) : (
              <div className="w-8 h-8 rounded bg-gray-200" />
            )}
            <div className="flex flex-col">
              <div className="font-medium">{item.name}</div>
              <div className="text-xs text-gray-500">ID: {item.id}</div>
            </div>
          </div>
        </td>

        {/* Doanh nghiệp */}
        <td className="px-4 py-2.5 border-r border-b border-line align-middle">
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
            <td key={key} className="border-b border-r border-line px-4 py-2.5">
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
