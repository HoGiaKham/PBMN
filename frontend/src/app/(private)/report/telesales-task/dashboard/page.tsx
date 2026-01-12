"use client"

import { useEffect, useState } from "react"
import { getTaskPerformance } from "@/features/report/services/report-service"
import type { TaskPerformanceResponse } from "@/features/report/types/TaskPerformance.type"
import { TaskPerformanceTable } from "./components/TaskPerformanceTable"
import TimeFilter from "@/app/(private)/report/ad-spend/TimeFilter"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import { LuRefreshCw } from "react-icons/lu"

export default function TelesalesTaskDashboardPage() {
  const [data, setData] = useState<TaskPerformanceResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Mặc định là tháng trước
  const getPreviousMonthDates = () => {
    const now = new Date()
    const fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const toDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999)
    return { fromDate, toDate }
  }

  const [selectedPreset, setSelectedPreset] = useState<TimePreset>("previousMonth")
  const [selectedFromDate, setSelectedFromDate] = useState<Date | null>(() => {
    return getPreviousMonthDates().fromDate
  })
  const [selectedToDate, setSelectedToDate] = useState<Date | null>(() => {
    return getPreviousMonthDates().toDate
  })

  const fetchData = async (fromDate: Date, toDate: Date) => {
    try {
      setIsLoading(true)
      setError(null)

      const result = await getTaskPerformance({
        /**
         * toISOString().split("T")[0]
         * nếu dùng method trên auto bị lùi 1 ngày ko phải lùi 7 tiếng,
         * Lệch ngày với user UTC+7
         */
        fromDate: fromDate.toLocaleDateString("en-CA"),
        toDate: toDate.toLocaleDateString("en-CA"),
      })
      setData(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (selectedFromDate && selectedToDate) {
      fetchData(selectedFromDate, selectedToDate)
    }
  }, [selectedFromDate, selectedToDate])

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setSelectedPreset(preset)
    setSelectedFromDate(from)
    setSelectedToDate(to)
  }

  const handleReload = () => {
    if (selectedFromDate && selectedToDate) {
      fetchData(selectedFromDate, selectedToDate)
    }
  }

  return (
    <div className="w-full">
      <div className="bg-slate-50 p-content">
        <div className="mb-4 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleReload}
            disabled={isLoading}
            className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Làm mới dữ liệu"
          >
            <LuRefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </button>
          <TimeFilter
            selectedPreset={selectedPreset}
            selectedFromDate={selectedFromDate}
            selectedToDate={selectedToDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>

        {error ? (
          <div className="rounded-lg border border-line bg-white p-8">
            <div className="text-center text-red-500">
              <p className="text-sm">{error}</p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="rounded-lg border border-line bg-white p-8">
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-gray-500">Đang tải dữ liệu...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {data?.groups && data.groups.length > 0 ? (
              data.groups.map((group) => (
                <div key={group.groupId} className="">
                  <h2 className="p-2 max-w-max rounded-t-df text-[0.9rem] font-semibold text-white bg-blue-800">
                    {group.groupName}
                  </h2>
                  <div className="p-4 border border-line rounded-b-df">
                    <TaskPerformanceTable users={group.users} isLoading={false} />
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-line bg-white p-8">
                <div className="flex items-center justify-center py-12">
                  <p className="text-sm text-gray-500">Không có dữ liệu</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
