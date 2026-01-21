"use client"

import TimeFilter from "@/components/common/TimeFilter"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { getDailyRevenueReport } from "@/features/report/services/report-service"
import type { AdSpendReportRequest } from "@/features/report/types/AdSpend.type"
import FlowGroupUserFilters from "@/components/common/report/FlowGroupUserFilters"
import { formatCurrency, formatLocalDateTime, formatNumberSimple, queryClientParams, startOfNextDay } from "@/lib/server"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import { useMemo, useState } from "react"
import { LuRefreshCw } from "react-icons/lu"
import DailyRevenueRow from "./DailyRevenueRow"
import DailyRevenueTotalRow from "./DailyRevenueTotalRow"

export interface DailyRevenueData {
  date: Date | string // Date object hoặc string từ API
  spend: number // TỔNG CHI PHÍ
  messaging: number // SỐ MESS
  initiateCheckout?: number // CHECKOUT
  purchase?: number // PURCHASE
  // Task performance metrics
  newContactCount?: number // SỐ LEAD MỚI
  oldContactCount?: number // SỐ LEAD CŨ
  newOrderCount?: number // SỐ ORDER MỚI
  oldOrderCount?: number // SỐ ORDER CŨ
  newRevenue?: number // MỚI (doanh thu mới)
  oldRevenue?: number // CŨ (doanh thu cũ)
  totalRevenue?: number // TỔNG DOANH THU
}

interface DailyRevenueTableProps {
  data?: DailyRevenueData[]
  isLoading?: boolean
}

const getDayOfWeek = (date: Date | string): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date
  const days = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"]
  return days[dateObj.getDay()]
}

const formatDate = (date: Date | string): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date
  const day = String(dateObj.getDate()).padStart(2, "0")
  const month = String(dateObj.getMonth() + 1).padStart(2, "0")
  const year = dateObj.getFullYear()
  return `${day}-${month}-${year}`
}

const formatPercentage = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "--"
  return `${value.toFixed(2)}%`
}

export default function DailyRevenueTable({
  data: propData,
  isLoading: propIsLoading,
}: DailyRevenueTableProps) {
  // Tính toán tháng này mặc định - theo logic preset "month" từ TimeFilter
  // Sử dụng formatLocalDateTime để lưu dưới dạng string (tránh timezone issues)
  const getDefaultDateRange = useMemo(() => {
    const now = new Date()
    // Tháng này: từ ngày 1 đến ngày cuối cùng trong tháng
    const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
    // Ngày cuối tháng: new Date(year, month + 1, 0) trả về ngày cuối của tháng hiện tại
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    const to = startOfNextDay(lastDayOfMonth) // Backend expects exclusive end date
    return {
      fromDate: formatLocalDateTime(from),
      toDate: formatLocalDateTime(to),
    }
  }, [])

  // Filter states - lưu dates dưới dạng string (như OrderFilter)
  const [timePreset, setTimePreset] = useState<TimePreset>("month")
  const [fromDate, setFromDate] = useState<string | null>(getDefaultDateRange.fromDate)
  const [toDate, setToDate] = useState<string | null>(getDefaultDateRange.toDate)
  const [flowId, setFlowId] = useState<string | null>(null)
  const [groupId, setGroupId] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)

  // Parse dates từ string để truyền vào TimeFilter (như OrderFilter)
  const fromDateObj = fromDate ? new Date(fromDate) : null
  const toDateObj = toDate ? new Date(toDate) : null

  const queryClient = useQueryClient()

  // Call API để load dữ liệu
  const { data: dailyRevenueData, isLoading: apiIsLoading, refetch } = useQuery({
    queryKey: [
      "report",
      "ad-spend",
      "daily-revenue",
      fromDate,
      toDate,
      flowId,
      groupId,
      userId,
    ],
    queryFn: () => {
      // Dates đã được format sẵn dưới dạng string
      const effectiveFromDate = fromDate || getDefaultDateRange.fromDate
      const effectiveToDate = toDate || getDefaultDateRange.toDate

      const payload: AdSpendReportRequest = {
        fromDate: effectiveFromDate,
        toDate: effectiveToDate,
        flowId: flowId || undefined,
        groupId: groupId || undefined,
        userId: userId || undefined,
      }

      return getDailyRevenueReport(payload)
    },
    enabled: Boolean(fromDate && toDate),
    ...queryClientParams,
  })

  // Handle reload dữ liệu
  const handleReload = async () => {
    // Refetch ngay lập tức
    await refetch()
  }

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    // Format dates thành string để lưu vào state (như OrderFilter)
    setFromDate(from ? formatLocalDateTime(from) : null)
    setToDate(to ? formatLocalDateTime(to) : null)
  }


  const isLoading = propIsLoading ?? apiIsLoading

  const getDateKey = (date: Date | string) => {
    const dateObj = typeof date === "string" ? new Date(date) : date
    const year = dateObj.getFullYear()
    const month = String(dateObj.getMonth() + 1).padStart(2, "0")
    const day = String(dateObj.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const todayStr = useMemo(() => {
    const now = new Date()
    return getDateKey(now)
  }, [])

  if (isLoading) {
    return (
      <div className="rounded-df border border-line bg-white p-3">
        <div className="mb-4 h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="overflow-x-auto">
          <div className="min-w-full">
            <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
            <div className="mt-2 space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 w-full animate-pulse rounded bg-slate-50" />
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-df border border-line bg-white p-3">
      {/* Filter Section */}
      <div className="mb-3 flex flex-col gap-3 md:flex-row items-end md:justify-between">
        <div className="flex-1 grid grid-cols-5 gap-2">
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDateObj}
            selectedToDate={toDateObj}
            onTimeRangeChange={handleTimeRangeChange}
          />
          <FlowGroupUserFilters
            flowId={flowId}
            groupId={groupId}
            userId={userId}
            onFlowChange={(flow) => setFlowId(flow?.id || null)}
            onGroupChange={(group) => setGroupId(group?.id || null)}
            onUserChange={(user) => setUserId(user?.id || null)}
          />

          {/* Reload button */}
          <button
            type="button"
            onClick={handleReload}
            disabled={isLoading}
            className="ml-auto mr-0 outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Làm mới dữ liệu"
          >
            <LuRefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col h-full overflow-hidden">
        <div className="relative">
          <div className="rounded-md border border-line custom-scrollbar h-[700px] overflow-x-auto overflow-y-auto">
            <table className="w-full min-w-max rounded-md border-separate border-spacing-0 text-sm leading-5">
              <thead
                className="bg-gray-50 border-b border-line"
                style={{ position: "sticky", top: 0, zIndex: 3 }}
              >
                {/* Group Header Row */}
                <tr>
                  <th
                    colSpan={2}
                    className="bg-gray-50 px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase border-b border-r border-line shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                    style={{ position: "sticky", left: 0, zIndex: 4 }}
                  ></th>
                  <th
                    colSpan={6}
                    className="bg-blue-100 px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l-0 border-line"
                  >
                    MARKETING
                  </th>
                  <th
                    colSpan={5}
                    className="bg-yellow-100 px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l-2 border-line"
                  >
                    SALE
                  </th>
                  <th
                    colSpan={6}
                    className="bg-green-100 px-3 py-2 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l-2 border-gray-300"
                  >
                    HIỆU QUẢ
                  </th>
                </tr>
                {/* Column Header Row */}
                <tr>
                  <th
                    className="bg-gray-50 px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line min-w-[100px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                    style={{ position: "sticky", left: 0, zIndex: 3 }}
                  >
                    Ngày
                  </th>
                  <th
                    className="bg-gray-50 px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line min-w-[90px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                    style={{ position: "sticky", left: 100, zIndex: 3 }}
                  >
                    Thứ
                  </th>

                  {/* MARKETING Section */}
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l-0 border-line min-w-[120px] bg-blue-50">
                    TỔNG CHI PHÍ
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-blue-50">
                    SỐ MESS
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-blue-50">
                    CPMess
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-blue-50">
                    CHECKOUT
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-blue-50">
                    PURCHASE
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[110px] bg-blue-50">
                    TỈ LỆ XIN SỐ
                  </th>
                  {/* SALE Section */}
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l-2 border-gray-300 min-w-[90px] bg-yellow-50">
                    SỐ LEAD
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[90px] bg-yellow-50">
                    CPL
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-yellow-50">
                    TỈ LỆ CHỐT
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-yellow-50">
                    SỐ ORDER
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[120px] bg-yellow-50">
                    AOV
                  </th>

                  {/* HIỆU QUẢ Section */}
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l-2 border-gray-300 min-w-[90px] bg-green-50">
                    CPO
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[120px] bg-green-50">
                    MỚI
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[120px] bg-green-50">
                    CŨ
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[130px] bg-green-50">
                    TỔNG DOANH THU
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-green-50">
                    CIR MỚI
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase border-b border-l border-line min-w-[100px] bg-green-50">
                    CIR TỔNG
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white border-separate border-spacing-0">
                {dailyRevenueData?.totalData && (
                  <DailyRevenueTotalRow row={dailyRevenueData.totalData} />
                )}
                {dailyRevenueData?.data.length === 0 ? (
                  <tr>
                    <td colSpan={19} className="px-3 py-8 text-center text-gray-500">
                      Không có dữ liệu
                    </td>
                  </tr>
                ) : (
                  dailyRevenueData?.data.map((row, index) => {
                    const rowDate = typeof row.date === "string" ? new Date(row.date) : row.date
                    const dateStr = getDateKey(rowDate)
                    const isToday = dateStr === todayStr

                    return (
                      <DailyRevenueRow
                        key={index}
                        row={row}
                        index={index}
                        isToday={isToday}
                      />
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
