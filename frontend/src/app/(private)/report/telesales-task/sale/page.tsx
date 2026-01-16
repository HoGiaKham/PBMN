"use client"

import { getTelesalesTaskStatistic } from "@/features/report/services/report-service"
import type {
  TelesalesTaskStatisticRequest,
  TelesalesTaskStatisticResponse,
} from "@/features/report/types/TelesalesTaskStatistic.type"
import { queryClientParams } from "@/lib/server"
import { LOCALE } from "@/lib/constants"
import { useQuery } from "@tanstack/react-query"
import { useState, useMemo } from "react"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import TimeFilter from "../../user-chat-statistic/TimeFilter"
import { GrLineChart } from "react-icons/gr"
import clsx from "clsx"

function TelesalesTaskSalePageSkeleton() {
  return (
    <div className="w-full">
      <div className="space-y-4 bg-slate-50 p-content">
        <div className="rounded-lg border border-line bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="h-6 w-48 animate-pulse rounded bg-slate-200/80" />
            <span className="h-10 w-[280px] animate-pulse rounded bg-slate-200/80" />
          </div>
          <div className="overflow-hidden rounded-lg border border-dashed border-slate-200">
            <div className="h-[400px] w-full animate-pulse bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TelesalesTaskSalePage() {
  const [selectedPreset, setSelectedPreset] = useState<TimePreset>("today")
  const [selectedFromDate, setSelectedFromDate] = useState<Date | null>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  })
  const [selectedToDate, setSelectedToDate] = useState<Date | null>(() => new Date())

  const reportParams = useMemo<TelesalesTaskStatisticRequest | null>(() => {
    if (!selectedFromDate || !selectedToDate) return null
    return {
      fromDate: selectedFromDate,
      toDate: selectedToDate,
    }
  }, [selectedFromDate, selectedToDate])

  const { data, isLoading, error } = useQuery<TelesalesTaskStatisticResponse | null>({
    queryKey: reportParams
      ? [
          "report",
          "telesales-task-statistic",
          reportParams.fromDate.toISOString(),
          reportParams.toDate.toISOString(),
        ]
      : ["report", "telesales-task-statistic", "no-params"],
    enabled: Boolean(reportParams),
    ...queryClientParams,
    queryFn: async () => {
      if (!reportParams) return null
      return getTelesalesTaskStatistic(reportParams)
    },
  })

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setSelectedPreset(preset)
    setSelectedFromDate(from)
    setSelectedToDate(to)
  }

  if (isLoading) {
    return <TelesalesTaskSalePageSkeleton />
  }

  if (error) {
    return (
      <div className="p-content">
        <div className="rounded-df border border-red-200 text-sm bg-red-50 p-3 text-red-700">
          Không thể tải dữ liệu thống kê tác nghiệp
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      {/* Header với filter */}
      <div className="border-b border-line bg-white px-4 py-content shadow">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <GrLineChart className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Báo cáo tác nghiệp Sale</h1>
              <p className="text-sm text-gray-500">Báo cáo tác nghiệp cho đội ngũ Sale</p>
            </div>
          </div>
          <TimeFilter
            selectedPreset={selectedPreset}
            selectedFromDate={selectedFromDate}
            selectedToDate={selectedToDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>
      </div>

      <div className="bg-slate-50 p-content">
        {data && data.groups && data.groups.length > 0 ? (
          <div className="space-y-6">
            {/* Summary */}
            <div className="flex items-center gap-6 text-sm text-gray-600">
              <span>
                <span className="font-semibold text-gray-700">Tổng số tác nghiệp:</span>{" "}
                {data.groups.reduce((sum, g) => sum + g.totalTasks, 0).toLocaleString(LOCALE)}
              </span>
              <span>
                <span className="font-semibold text-gray-700">Số nhóm:</span> {data.groups.length}
              </span>
              {data && (
                <span>
                  <span className="font-semibold text-gray-700">Khoảng thời gian:</span>{" "}
                  {new Date(data.range.fromDate).toLocaleDateString(LOCALE)} -{" "}
                  {new Date(data.range.toDate).toLocaleDateString(LOCALE)}
                </span>
              )}
            </div>

            {/* Tables for each group */}
            {data.groups.map((group) => (
              <div key={group.groupId} className="rounded-lg border border-line bg-white p-6">
                <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">{group.groupName}</h2>
                    <p className="text-sm text-gray-500">
                      Tổng: {group.totalTasks.toLocaleString(LOCALE)} tác nghiệp
                    </p>
                  </div>
                </div>

                {/* Flows in this group */}
                {group.flows && group.flows.length > 0 ? (
                  <div className="space-y-4">
                    {group.flows.map((flow) => (
                      <div
                        key={flow.flowId || "no-flow"}
                        className="rounded-lg border border-gray-200 bg-gray-50 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="font-medium text-gray-800">{flow.flowName}</h3>
                          <span className="text-sm text-gray-600">
                            {flow.totalTasks.toLocaleString(LOCALE)} tác nghiệp
                          </span>
                        </div>

                        {/* Users table */}
                        {flow.users && flow.users.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead>
                                <tr className="border-b border-gray-200">
                                  <th className="px-4 py-2 text-left text-sm font-semibold text-gray-700">
                                    Người dùng
                                  </th>
                                  <th className="px-4 py-2 text-right text-sm font-semibold text-gray-700">
                                    Số lượng
                                  </th>
                                  <th className="px-4 py-2 text-right text-sm font-semibold text-gray-700">
                                    Tỉ lệ
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {flow.users.map((user) => (
                                  <tr key={user.userId} className="border-b border-gray-100">
                                    <td className="px-4 py-2 text-sm text-gray-900">
                                      {user.fullName}
                                    </td>
                                    <td className="px-4 py-2 text-right text-sm text-gray-700">
                                      {user.taskCount.toLocaleString(LOCALE)}
                                    </td>
                                    <td className="px-4 py-2 text-right text-sm text-gray-600">
                                      {user.percentage.toFixed(2)}%
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">Không có dữ liệu người dùng</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Không có dữ liệu flow</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-line bg-white p-8">
            <div className="text-center text-gray-500">
              <p className="text-sm">Không có dữ liệu thống kê trong khoảng thời gian này</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
