"use client"

import { memo } from "react"
import { LOCALE } from "@/lib/constants"
import type { UserChatStatisticGroup } from "@/features/report/types/UserChatStatistic.type"
import clsx from "clsx"

interface UserChatStatisticTableProps {
  isLoading: boolean
  group: UserChatStatisticGroup | null | undefined
  checkedUsers: Set<string>
  onUserCheckChange: (userId: string, checked: boolean) => void
}

function UserChatStatisticTable({
  isLoading,
  group,
  checkedUsers,
  onUserCheckChange,
}: UserChatStatisticTableProps) {
  if (isLoading) {
    return (
      <div className="p-8 text-center text-gray-500">
        <div className="inline-flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-300 border-t-transparent" />
          Đang tải dữ liệu...
        </div>
      </div>
    )
  }

  if (!group || !group.users || group.users.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        Không có dữ liệu thống kê tin nhắn trong khoảng thời gian này
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-max border-separate border-spacing-0 text-sm leading-5">
        <thead className="bg-gray-50 border-b border-line">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line w-12">
              <input
                type="checkbox"
                checked={
                  group.users.length > 0 && group.users.every((u) => checkedUsers.has(u.userId))
                }
                onChange={(e) => {
                  group.users.forEach((u) => {
                    onUserCheckChange(u.userId, e.target.checked)
                  })
                }}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line">
              STT
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line">
              Tên người dùng
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase border-b border-r border-line">
              Số tin nhắn
            </th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase border-b border-r border-line">
              Tỉ lệ (%)
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b">
              Thanh tỉ lệ
            </th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {group.users.map((user, index) => {
            const percentage = user.percentage || 0
            const isChecked = checkedUsers.has(user.userId)
            return (
              <tr
                key={user.userId}
                className={clsx(
                  "transition-colors hover:bg-gray-50",
                  index % 2 === 0 ? "bg-white" : "bg-gray-50/50",
                  !isChecked && "opacity-50",
                )}
              >
                <td className="px-4 py-4 border-r border-line">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => onUserCheckChange(user.userId, e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </td>
                <td className="px-4 py-4 text-gray-600 border-r border-line font-medium">
                  {index + 1}
                </td>
                <td className="px-4 py-4 text-gray-900 border-r border-line font-medium">
                  {user.fullName || `User ${user.userId}`}
                </td>
                <td className="px-4 py-4 text-right text-gray-900 border-r border-line font-semibold">
                  {user.messageCount.toLocaleString(LOCALE)}
                </td>
                <td className="px-4 py-4 text-right text-gray-900 border-r border-line font-semibold">
                  {percentage.toFixed(2)}%
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-xs text-gray-500 min-w-[50px] text-right">
                      {percentage.toFixed(1)}%
                    </span>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot className="bg-gray-50 border-t-2 border-gray-300">
          <tr>
            <td
              colSpan={3}
              className="px-4 py-4 text-xs font-semibold text-gray-700 uppercase border-r border-t border-line"
            >
              Tổng cộng
            </td>
            <td className="px-4 py-4 text-right font-bold text-gray-900 border-r border-t border-line">
              {group.totalMessages.toLocaleString(LOCALE)}
            </td>
            <td className="px-4 py-4 text-right font-bold text-gray-900 border-r border-t border-line">
              100.00%
            </td>
            <td className="px-4 py-4 border-t border-line">
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full" style={{ width: "100%" }} />
                </div>
                <span className="text-xs text-gray-500 min-w-[50px] text-right">100.0%</span>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

export default memo(UserChatStatisticTable)
