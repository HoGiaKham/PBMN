import clsx from "clsx"
import { memo } from "react"

import { formatViCurrency } from "@/lib/server"
import { AdSpendReportUser } from "@/features/report/services/report-service"

interface UserSpendTableProps {
  isLoading: boolean
  users: AdSpendReportUser[]
  usersWithPlaceholders: AdSpendReportUser[]
  dateColumns: Date[]
  todayStr: string
  onUserClick: (userId: number) => void
}

function UserSpendTable({
  isLoading,
  users,
  usersWithPlaceholders,
  dateColumns,
  todayStr,
  onUserClick,
}: UserSpendTableProps) {
  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Đang tải...</div>
  }

  if (!users || users.length === 0 || dateColumns.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        Không có dữ liệu chi phí theo user
      </div>
    )
  }

  const rows = usersWithPlaceholders.length > 0 ? usersWithPlaceholders : users

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar min-h-0">
        <table className="w-full min-w-max h-full border-separate border-spacing-0">
          <thead className="bg-gray-50 border-b border-line sticky top-0 z-[3]">
            <tr>
              <th className="sticky left-0 z-[3] bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)] relative after:content-[''] after:absolute after:top-0 after:right-[-1px] after:h-full after:w-px after:bg-line">
                Tên nhân viên
              </th>
              {dateColumns.map((date) => {
                const dateStr = date.toISOString().split("T")[0]
                const isToday = dateStr === todayStr
                return (
                  <th
                    key={dateStr}
                    className={clsx(
                      "px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase min-w-[100px]",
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
              <th className="sticky right-0 z-[3] bg-gray-50 px-3 py-2 text-right text-xs font-semibold text-gray-700 uppercase min-w-[120px] border-l border-line shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)] relative before:content-[''] before:absolute before:top-0 before:left-[-1px] before:h-full before:w-px before:bg-line">
                Tổng cộng
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-line border-separate border-spacing-0">
            {rows.map((user) => {
              const isPlaceholder = user.userId < 0
              const dailyMap = new Map(user.dailySpend.map((d) => [d.date, d.spend]))

              return (
                <tr key={user.userId} className="transition-colors hover:bg-gray-50">
                  <td className="sticky left-0 z-[2] bg-white hover:bg-gray-50 px-3 py-2 text-sm border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)] relative after:content-[''] after:absolute after:top-0 after:right-[-1px] after:h-full after:w-px after:bg-line">
                    {!isPlaceholder && (
                      <button
                        type="button"
                        onClick={() => onUserClick(user.userId)}
                        className="text-blue-600 hover:text-blue-800 hover:underline font-medium cursor-pointer text-left"
                      >
                        {user.fullName || `User ${user.userId}`}
                      </button>
                    )}
                  </td>
                  {dateColumns.map((date, index) => {
                    const dateStr = date.toISOString().split("T")[0]
                    const isToday = dateStr === todayStr
                    const spend = dailyMap.get(dateStr) || 0
                    return (
                      <td
                        key={dateStr}
                        className={clsx(
                          "px-3 py-2 text-right border-line text-[0.775rem]",
                          index === 0 ? "border-l-0" : "border-l",
                          isToday && "bg-blue-50",
                        )}
                      >
                        {spend > 0 ? formatViCurrency(spend) : "-"}
                      </td>
                    )
                  })}
                  <td className="sticky right-0 z-[2] bg-white hover:bg-gray-50 px-3 py-2 text-right text-sm font-semibold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)] relative before:content-[''] before:absolute before:top-0 before:left-[-1px] before:h-full before:w-px before:bg-line">
                    {formatViCurrency(user.totalSpend)}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-gray-50 border-t-2 border-gray-300 sticky bottom-0 z-20">
            <tr>
              <td className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-[0.775rem] font-semibold text-gray-900 border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)] relative after:content-[''] after:absolute after:top-0 after:right-[-1px] after:h-full after:w-px after:bg-line">
                <div className="flex items-center gap-2">Tổng cộng</div>
              </td>
              {dateColumns.map((date) => {
                const dateStr = date.toISOString().split("T")[0]
                const isToday = dateStr === todayStr
                const total = users.reduce((sum, user) => {
                  const daily = user.dailySpend.find((d) => d.date === dateStr)
                  return sum + (daily?.spend || 0)
                }, 0)

                return (
                  <td
                    key={dateStr}
                    className={clsx(
                      "px-3 py-3 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[100px]",
                      isToday && "bg-blue-100",
                    )}
                  >
                    {total > 0 ? formatViCurrency(total) : "-"}
                  </td>
                )
              })}
              <td className="sticky right-0 z-40 bg-gray-50 px-3 py-2 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)] relative before:content-[''] before:absolute before:top-0 before:left-[-1px] before:h-full before:w-px before:bg-line">
                {formatViCurrency(
                  users.reduce((sum: number, user: AdSpendReportUser) => sum + user.totalSpend, 0),
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export default memo(UserSpendTable)

