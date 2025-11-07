import clsx from "clsx"
import { memo } from "react"
import { LuDollarSign } from "react-icons/lu"

import {
  AdSpendReportUser,
  type AccountSpendDetailWithDaily,
} from "@/features/report/services/report-service"
import { formatViCurrency } from "@/lib/server"

interface AccountSpendTableProps {
  isLoading: boolean
  userReport?: AdSpendReportUser
  accountsWithPlaceholders: AccountSpendDetailWithDaily[]
  dateColumns: Date[]
  todayStr: string
  hasSelectedUser: boolean
}

function AccountSpendTable({
  isLoading,
  userReport,
  accountsWithPlaceholders,
  dateColumns,
  todayStr,
  hasSelectedUser,
}: AccountSpendTableProps) {
  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Đang tải...</div>
  }

  if (!hasSelectedUser) {
    return (
      <div className="p-8 text-center text-gray-500">
        Vui lòng chọn user từ tab &quot;Theo User&quot;
      </div>
    )
  }

  if (!userReport || dateColumns.length === 0) {
    return <div className="p-8 text-center text-gray-500">Không có dữ liệu</div>
  }

  if (!userReport.accounts || userReport.accounts.length === 0) {
    return <div className="p-8 text-center text-gray-500">Không có dữ liệu account</div>
  }

  const rows = accountsWithPlaceholders.length > 0 ? accountsWithPlaceholders : userReport.accounts

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="bg-blue-50 border-b border-line px-3 py-2 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-gray-600">User</div>
            <div className="text-lg font-semibold text-gray-900">
              {userReport.fullName || `User ${userReport.userId}`}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-600">Tổng chi phí</div>
            <div className="text-xl font-bold text-blue-700">
              {formatViCurrency(userReport.totalSpend)}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar min-h-0">
        <table className="w-full min-w-max border-separate border-spacing-0">
          <thead className="bg-gray-50 border-b border-line sticky top-0 z-20">
            <tr>
              <th className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)] relative after:content-[''] after:absolute after:top-0 after:right-[-1px] after:h-full after:w-px after:bg-line">
                Tên Account
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase min-w-[150px] border-r border-line">
                Provider ID
              </th>
              {dateColumns.map((date) => {
                const dateStr = date.toISOString().split("T")[0]
                const isToday = dateStr === todayStr
                return (
                  <th
                    key={dateStr}
                    className={clsx(
                      "px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase min-w-[100px]",
                      isToday && "bg-blue-100",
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
              <th className="sticky right-0 z-40 bg-gray-50 px-3 py-2 text-right text-xs font-semibold text-gray-700 uppercase min-w-[120px] border-l border-line shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)] relative before:content-[''] before:absolute before:top-0 before:left-[-1px] before:h-full before:w-px before:bg-line">
                Tổng cộng
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-line">
            {rows.map((account) => {
              const isPlaceholder = account.accountId < 0
              const dailyMap = new Map(account.dailySpend.map((d) => [d.date, d.spend]))

              return (
                <tr
                  key={account.accountId}
                  className={clsx(
                    "transition-colors",
                    isPlaceholder ? "opacity-0 pointer-events-none" : "hover:bg-gray-50",
                  )}
                >
                  <td className="sticky left-0 z-30 bg-white hover:bg-gray-50 px-3 py-2 text-sm font-medium text-gray-900 border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)] relative after:content-[''] after:absolute after:top-0 after:right-[-1px] after:h-full after:w-px after:bg-line">
                    {!isPlaceholder && (account.accountName || `Account ${account.accountId}`)}
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-600 min-w-[150px] border-r border-line">
                    {!isPlaceholder && account.accountProviderId}
                  </td>
                  {dateColumns.map((date) => {
                    const dateStr = date.toISOString().split("T")[0]
                    const isToday = dateStr === todayStr
                    const spend = dailyMap.get(dateStr) || 0
                    return (
                      <td
                        key={dateStr}
                        className={clsx(
                          "px-3 py-3 text-right text-sm border-l border-line",
                          isToday && "bg-blue-50",
                        )}
                      >
                        {spend > 0 ? formatViCurrency(spend) : "-"}
                      </td>
                    )
                  })}
                  <td className="sticky right-0 z-30 bg-white hover:bg-gray-50 px-3 py-2 text-right text-sm font-semibold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)] relative before:content-[''] before:absolute before:top-0 before:left-[-1px] before:h-full before:w-px before:bg-line">
                    {formatViCurrency(account.totalSpend)}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-gray-50 border-t-2 border-gray-300 sticky bottom-0 z-20">
            <tr>
              <td
                colSpan={2}
                className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-900 border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)] relative after:content-[''] after:absolute after:top-0 after:right-[-1px] after:h-full after:w-px after:bg-line"
              >
                <div className="flex items-center gap-2">
                  <LuDollarSign className="w-4 h-4 text-blue-600" />
                  Tổng cộng
                </div>
              </td>
              {dateColumns.map((date) => {
                const dateStr = date.toISOString().split("T")[0]
                const isToday = dateStr === todayStr
                const total = (userReport.accounts ?? [])
                  .filter((acc) => acc.accountId >= 0)
                  .reduce((sum, account) => {
                    const daily = account.dailySpend.find((d) => d.date === dateStr)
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
                  (userReport.accounts ?? [])
                    .filter((acc) => acc.accountId >= 0)
                    .reduce((sum: number, account) => sum + account.totalSpend, 0),
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export default memo(AccountSpendTable)

