import clsx from "clsx"
import { memo } from "react"

import { formatViCurrency } from "@/lib/server"
import { AdSpendChannelSummary } from "@/features/report/services/report-service"

const getDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

interface ChannelSpendTableProps {
  isLoading: boolean
  channels: AdSpendChannelSummary[]
  ownerName?: string
  dateColumns: Date[]
  todayStr: string
}

function AccountSpendTable({
  isLoading,
  channels,
  ownerName,
  dateColumns,
  todayStr,
}: ChannelSpendTableProps) {
  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Đang tải...</div>
  }

  if (!channels || channels.length === 0 || dateColumns.length === 0) {
    return <div className="p-8 text-center text-gray-500">Không có dữ liệu theo channel</div>
  }

  const totalByDate = dateColumns.map((date) => {
    const dateStr = getDateKey(date)
    const total = channels.reduce((sum, channel) => {
      const daily = channel.dailySpend.find((d) => d.date === dateStr)
      return sum + (daily?.spend || 0)
    }, 0)
    return { dateStr, total }
  })

  const totalSpend = channels.reduce((sum, channel) => sum + channel.totalSpend, 0)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar">
        <table className="w-full min-w-max border-separate border-spacing-0">
          <thead className="sticky top-0 z-10 bg-gray-50 border-b border-line">
            <tr>
              <th
                className="left-0 z-20 bg-gray-50 px-3 py-2 text-left text-xs font-semibold uppercase text-gray-700 border-r border-line min-w-[170px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", left: 0 }}
              >
                Owner
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-gray-700 border-r border-line min-w-[200px]">
                Channel
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold uppercase text-gray-700 border-r border-line min-w-[140px]">
                Provider ID
              </th>
              {dateColumns.map((date) => {
                const dateStr = getDateKey(date)
                const isToday = dateStr === todayStr
                return (
                  <th
                    key={dateStr}
                    className={clsx(
                      "px-3 py-2 text-center text-xs font-semibold uppercase text-gray-700 min-w-[90px]",
                      isToday && "bg-blue-100 border-l border-r border-line",
                    )}
                  >
                    <div className="flex flex-col">
                      <span>{date.toLocaleDateString("vi-VN", { weekday: "short" })}</span>
                      <span className="text-[10px] font-normal">
                        {date.toLocaleDateString("vi-VN", {
                          day: "2-digit",
                          month: "2-digit",
                        })}
                      </span>
                    </div>
                  </th>
                )
              })}
              <th
                className="right-0 z-20 bg-gray-50 px-3 py-2 text-right text-xs font-semibold uppercase text-gray-700 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", right: 0 }}
              >
                Tổng cộng
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-line">
            {channels.map((channel, index) => {
              const dailyMap = new Map(channel.dailySpend.map((d) => [d.date, d.spend]))
              const rowSpan = channels.length

              return (
                <tr key={`${channel.userId}-${channel.adChannelId}`} className="transition-colors hover:bg-gray-50">
                  {index === 0 && (
                    <td
                      className="left-0 z-10 bg-white px-3 py-2 text-sm font-semibold text-gray-900 border-r border-line min-w-[170px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                      style={{ position: "sticky", left: 0 }}
                      rowSpan={rowSpan}
                    >
                      {ownerName || channel.userFullName || `User ${channel.userId}`}
                    </td>
                  )}
                  <td className="px-3 py-2 text-sm font-medium text-gray-900 border-r border-line min-w-[200px]">
                    {channel.adChannelName || `Channel ${channel.adChannelId}`}
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-600 border-r border-line">
                    {channel.adProviderId || "-"}
                  </td>
                  {dateColumns.map((date) => {
                    const dateStr = getDateKey(date)
                    const isToday = dateStr === todayStr
                    const spend = dailyMap.get(dateStr) || 0
                    return (
                      <td
                        key={`${channel.adChannelId}-${dateStr}`}
                        className={clsx(
                          "px-3 py-3 text-right text-sm border-l border-line",
                          isToday && "bg-blue-50",
                        )}
                      >
                        {spend > 0 ? formatViCurrency(spend) : "-"}
                      </td>
                    )
                  })}
                  <td
                    className="right-0 z-10 bg-white px-3 py-2 text-right text-sm font-semibold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                    style={{ position: "sticky", right: 0 }}
                  >
                    {formatViCurrency(channel.totalSpend)}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-gray-50 border-t-2 border-gray-200" style={{ position: "sticky", bottom: 0, zIndex: 20 }}>
            <tr>
              <td
                colSpan={2}
                className="left-0 z-20 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-900 border-r border-line shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", left: 0 }}
              >
                Tổng cộng
              </td>
              {totalByDate.map(({ dateStr, total }) => {
                const isToday = dateStr === todayStr
                return (
                  <td
                    key={`total-${dateStr}`}
                    className={clsx(
                      "px-3 py-2 text-right text-sm font-bold text-gray-900 border-l border-line",
                      isToday && "bg-blue-100",
                    )}
                  >
                    {total > 0 ? formatViCurrency(total) : "-"}
                  </td>
                )
              })}
              <td
                className="right-0 z-20 bg-gray-50 px-3 py-2 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", right: 0 }}
              >
                {formatViCurrency(totalSpend)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export default memo(AccountSpendTable)

