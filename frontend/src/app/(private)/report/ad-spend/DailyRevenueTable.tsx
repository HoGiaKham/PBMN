"use client"

import clsx from "clsx"
import { LOCALE } from "@/lib/constants"
import { formatViCurrency, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import {
  getDailyRevenueReport,
  type DailyRevenueData as DailyRevenueDataApi,
} from "@/features/report/services/report-service"
import type { AdSpendReportRequest } from "@/features/report/types/AdSpend.type"

export interface DailyRevenueData {
  date: Date
  spend: number // TỔNG CHI PHÍ
  messaging: number // SỐ MESS
  initiateCheckout?: number // CHECKOUT
  purchase?: number // PURCHASE
  // Các field sau sẽ được thêm sau
  lead?: number // SỐ LEAD
  order?: number // SỐ ORDER
  newRevenue?: number // MỚI (doanh thu mới)
  oldRevenue?: number // CŨ (doanh thu cũ)
}

interface DailyRevenueTableProps {
  data?: DailyRevenueData[]
  isLoading?: boolean
  dateRange?: { fromDate: Date; toDate: Date }
}

const getDayOfWeek = (date: Date): string => {
  const days = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"]
  return days[date.getDay()]
}

const formatDate = (date: Date): string => {
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const year = date.getFullYear()
  return `${day}-${month}-${year}`
}

const formatPercentage = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "--"
  return `${value.toFixed(2)}%`
}

const formatCurrency = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "--"
  return formatViCurrency(value)
}

const formatNumber = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "--"
  return value.toLocaleString(LOCALE)
}

export default function DailyRevenueTable({
  data: propData,
  isLoading: propIsLoading,
  dateRange,
}: DailyRevenueTableProps) {
  // Tính toán tháng này mặc định
  const defaultDateRange = useMemo(() => {
    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    start.setHours(0, 0, 0, 0)

    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    end.setHours(23, 59, 59, 999)

    return { fromDate: start, toDate: end }
  }, [])

  const queryDateRange = dateRange || defaultDateRange

  // Call API để load dữ liệu
  const { data: apiData, isLoading: apiIsLoading } = useQuery({
    queryKey: [
      "report",
      "ad-spend",
      "daily-revenue",
      queryDateRange.fromDate.toISOString(),
      queryDateRange.toDate.toISOString(),
    ],
    queryFn: () => {
      const payload: AdSpendReportRequest = {
        fromDate: queryDateRange.fromDate,
        toDate: queryDateRange.toDate,
      }
      return getDailyRevenueReport(payload)
    },
    ...queryClientParams,
  })

  // Map dữ liệu từ API sang format component
  const mappedData = useMemo(() => {
    if (propData) return propData

    if (!apiData?.data) return []

    return apiData.data.map((item: DailyRevenueDataApi) => ({
      date: new Date(item.date),
      spend: item.spend,
      messaging: item.messaging,
      initiateCheckout: item.initiateCheckout,
      purchase: item.purchase,
      // Các field khác sẽ được thêm sau
      lead: undefined,
      order: undefined,
      newRevenue: undefined,
      oldRevenue: undefined,
    }))
  }, [propData, apiData])

  const isLoading = propIsLoading ?? apiIsLoading

  const sortedData = useMemo(() => {
    return [...mappedData].sort((a, b) => a.date.getTime() - b.date.getTime())
  }, [mappedData])

  const getDateKey = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  const todayStr = useMemo(() => {
    const now = new Date()
    return getDateKey(now)
  }, [])

  if (isLoading) {
    return (
      <div className="rounded-lg border border-line bg-white p-5">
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
    <div className="rounded-lg border border-line bg-white p-5">
      <div className="flex flex-col h-full overflow-hidden">
        <div className="relative">
          <div className="border border-line custom-scrollbar max-h-[700px] overflow-x-auto overflow-y-auto">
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
                {sortedData.length === 0 ? (
                  <tr>
                    <td colSpan={19} className="px-3 py-8 text-center text-gray-500">
                      Không có dữ liệu
                    </td>
                  </tr>
                ) : (
                  sortedData.map((row, index) => {
                    const dateStr = getDateKey(row.date)
                    const isToday = dateStr === todayStr

                    // Tính toán các giá trị
                    const cpmess = row.messaging > 0 ? row.spend / row.messaging : null
                    const requestRate =
                      row.lead !== undefined && row.messaging > 0
                        ? (row.lead / row.messaging) * 100
                        : null
                    const cpl = row.lead !== undefined && row.lead > 0 ? row.spend / row.lead : null
                    const closingRate =
                      row.lead !== undefined && row.order !== undefined && row.lead > 0
                        ? (row.order / row.lead) * 100
                        : null
                    const aov =
                      row.order !== undefined && row.newRevenue !== undefined && row.order > 0
                        ? row.newRevenue / row.order
                        : null
                    const cpo =
                      row.order !== undefined && row.order > 0 ? row.spend / row.order : null
                    const totalRevenue =
                      row.newRevenue !== undefined && row.oldRevenue !== undefined
                        ? row.newRevenue + row.oldRevenue
                        : null
                    const cirNew =
                      row.newRevenue !== undefined && row.newRevenue > 0
                        ? (row.spend / row.newRevenue) * 100
                        : null
                    const cirTotal =
                      totalRevenue !== null && totalRevenue > 0
                        ? (row.spend / totalRevenue) * 100
                        : null

                    return (
                      <tr
                        key={index}
                        className={clsx(
                          "transition-colors hover:bg-gray-50",
                          index % 2 === 0 ? "bg-white" : "bg-slate-50",
                        )}
                      >
                        <td
                          className={clsx(
                            "px-3 py-4 border-r border-line min-w-[100px] font-medium text-gray-900 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                          )}
                          style={{ position: "sticky", left: 0, zIndex: 2 }}
                        >
                          {formatDate(row.date)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 border-r border-line min-w-[90px] font-medium text-gray-600 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                          )}
                          style={{ position: "sticky", left: 100, zIndex: 2 }}
                        >
                          {getDayOfWeek(row.date)}
                        </td>

                        {/* SALE Section */}
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l-0 border-line min-w-[120px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(row.spend)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumber(row.messaging)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(cpmess)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumber(row.initiateCheckout)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumber(row.purchase)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[110px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(requestRate)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l-2 border-gray-300 min-w-[90px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumber(row.lead)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[90px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(cpl)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(closingRate)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumber(row.order)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[120px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(aov)}
                        </td>

                        {/* HIỆU QUẢ Section */}
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l-2 border-gray-300 min-w-[90px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(cpo)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[120px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(row.newRevenue)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[120px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(row.oldRevenue)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[130px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(totalRevenue)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(cirNew)}
                        </td>
                        <td
                          className={clsx(
                            "px-3 py-4 text-right border-l border-line min-w-[100px] font-medium text-slate-800 transition-colors",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(cirTotal)}
                        </td>
                      </tr>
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
