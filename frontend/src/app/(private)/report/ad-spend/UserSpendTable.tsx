import clsx from "clsx"
import { memo } from "react"

import { formatViCurrency } from "@/lib/server"
import { AdSpendReportUser } from "@/features/report/services/report-service"

const getDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

interface UserSpendTableProps {
  isLoading: boolean
  users: AdSpendReportUser[]
  dateColumns: Date[]
  todayStr: string
  onUserClick?: (userId: number) => void
  selectedUserId?: number | null
}

function UserSpendTable({
  isLoading,
  users,
  dateColumns,
  todayStr,
  onUserClick,
  selectedUserId,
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

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar min-h-0">
        <table className="w-full min-w-max h-full border-separate border-spacing-0">
          <thead className="bg-gray-50 border-b border-line" style={{ position: "sticky", top: 0, zIndex: 3 }}>
            <tr>
              <th
                className="bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", left: 0, zIndex: 3 }}
              >
                Tên nhân viên
              </th>
              {dateColumns.map((date, index) => {
                const dateStr = getDateKey(date)
                const isToday = dateStr === todayStr
                return (
                  <th
                    key={dateStr}
                    className={clsx(
                      "px-3 py-3 text-center text-xs border-line border-b font-semibold text-gray-700 uppercase min-w-[100px]",
                      index === 0 ? "border-l-0" : "border-l",
                      isToday && "bg-blue-100",
                    )}
                  >
                    <div className="flex flex-col">
                      <span className="inline-block mb-1">{date.toLocaleDateString("vi-VN", { weekday: "short" })}</span>
                      <span className="text-[0.75rem] font-semibold">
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
                className="bg-gray-50 px-3 py-2 text-right text-xs font-semibold text-gray-700 uppercase min-w-[120px] border-b border-l border-line shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", right: 0, zIndex: 3 }}
              >
                Tổng cộng
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-line border-separate border-spacing-0">
            {users.map((user) => {
              const isPlaceholder = user.userId < 0
              const dailyMap = new Map(user.dailySpend.map((d) => [d.date, d.spend]))
              const isSelected = !isPlaceholder && selectedUserId === user.userId

              return (
                <tr
                  key={user.userId}
                  className={clsx(
                    "transition-colors",
                    isPlaceholder
                      ? "opacity-0 pointer-events-none"
                      : isSelected
                        ? "bg-blue-50/70"
                        : "hover:bg-gray-50",
                  )}
                >
                  <td
                    className="bg-white hover:bg-gray-50 px-3 py-2 text-sm border-r border-line min-w-[240px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                    style={{ position: "sticky", left: 0, zIndex: 2 }}
                  >
                    {!isPlaceholder && (
                      <button
                        type="button"
                        onClick={() => onUserClick?.(user.userId)}
                        className={clsx(
                          "w-full text-left font-semibold",
                          isSelected ? "text-blue-700" : "text-blue-600 hover:text-blue-800",
                        )}
                      >
                        {user.fullName || `Nhân viên ${user.userId}`}
                      </button>
                    )}
                  </td>
                  {dateColumns.map((date, index) => {
                    const dateStr = getDateKey(date)
                    const isToday = dateStr === todayStr
                    const spend = dailyMap.get(dateStr) || 0
                    return (
                      <td
                        key={dateStr}
                        className={clsx(
                          "px-3 py-2 text-right border-line text-[0.8rem] font-medium text-slate-800",
                          index === 0 ? "border-l-0" : "border-l",
                          isToday && "bg-blue-50",
                        )}
                      >
                        {spend > 0 ? formatViCurrency(spend) : "-"}
                      </td>
                    )
                  })}
                  <td
                    className="bg-white hover:bg-gray-50 px-3 py-2 text-right text-sm font-semibold text-gray-900 border-l border-line min-w-[150px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                    style={{ position: "sticky", right: 0, zIndex: 2 }}
                  >
                    {formatViCurrency(user.totalSpend)}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot
            className="bg-gray-50 border-t-2 border-gray-300"
            style={{ position: "sticky", bottom: 0, zIndex: 20 }}
          >
            <tr>
              <td
                className="bg-gray-50 px-3 py-2 text-[0.775rem] font-semibold text-gray-900 border-r border-t border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", left: 0, zIndex: 4 }}
              >
                <div className="flex items-center gap-2">Tổng cộng</div>
              </td>
              {dateColumns.map((date, index) => {
                const dateStr = getDateKey(date)
                const isToday = dateStr === todayStr
                const total = users.reduce((sum, user) => {
                  const daily = user.dailySpend.find((d) => d.date === dateStr)
                  return sum + (daily?.spend || 0)
                }, 0)

                return (
                  <td
                    key={dateStr}
                    className={clsx(
                      "px-3 py-3 text-right text-[0.8rem] font-bold text-gray-900 border-l border-t border-line min-w-[100px]",
                      index === 0 ? "border-l-0" : "border-l",
                      isToday && "bg-blue-100",
                    )}
                  >
                    {total > 0 ? formatViCurrency(total) : "-"}
                  </td>
                )
              })}
              <td
                className="bg-gray-50 px-3 py-2 text-right text-sm font-bold text-gray-900 border-l border-t border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                style={{ position: "sticky", right: 0, zIndex: 4 }}
              >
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

