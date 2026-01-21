"use client"

import TimeFilter from "@/components/common/TimeFilter"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import { getDailyRevenueReport } from "@/features/report/services/report-service"
import type { AdSpendReportRequest } from "@/features/report/types/AdSpend.type"
import { useAllTelesalesFlowAssignmentsQuery } from "@/features/telesales/queries/useTelesalesFlowAssignmentQuery"
import { formatCurrency, formatLocalDateTime, formatNumberSimple, queryClientParams, startOfNextDay } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import clsx from "clsx"
import { useMemo, useState } from "react"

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

  // Fetch flows for dropdown
  const { data: flows } = useAllTelesalesFlowAssignmentsQuery()

  // Parse dates từ string để truyền vào TimeFilter (như OrderFilter)
  const fromDateObj = fromDate ? new Date(fromDate) : null
  const toDateObj = toDate ? new Date(toDate) : null

  // Call API để load dữ liệu
  const { data: apiData, isLoading: apiIsLoading } = useQuery({
    queryKey: [
      "report",
      "ad-spend",
      "daily-revenue",
      fromDate,
      toDate,
      flowId,
    ],
    queryFn: () => {
      // Dates đã được format sẵn dưới dạng string
      const effectiveFromDate = fromDate || getDefaultDateRange.fromDate
      const effectiveToDate = toDate || getDefaultDateRange.toDate

      const payload: AdSpendReportRequest = {
        fromDate: effectiveFromDate,
        toDate: effectiveToDate,
        flowId: flowId || undefined,
      }

      return getDailyRevenueReport(payload)
    },
    enabled: Boolean(fromDate && toDate),
    ...queryClientParams,
  })

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    // Format dates thành string để lưu vào state (như OrderFilter)
    setFromDate(from ? formatLocalDateTime(from) : null)
    setToDate(to ? formatLocalDateTime(to) : null)
  }

  const isLoading = propIsLoading ?? apiIsLoading

  // Sử dụng dữ liệu thuần từ API hoặc propData
  const data = propData || apiData?.data || []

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
        <div className="flex-1 flex items-center gap-3">
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDateObj}
            selectedToDate={toDateObj}
            onTimeRangeChange={handleTimeRangeChange}
            containerClassName="!w-[200px]"
            buttonClassName="!w-[200px]"
          />
          <SelectDropdown
            options={
              flows?.map((flow) => ({
                value: flow.id,
                label: flow.name,
              })) || []
            }
            value={flowId}
            onChange={(val) => setFlowId(val)}
            placeholder="Chọn flow..."
            className="w-[250px]"
            buttonClassName="w-[250px]"
          />
        </div>
      </div>

      <div className="flex flex-col h-full overflow-hidden">
        <div className="relative">
          <div className="rounded-md border border-line custom-scrollbar max-h-[700px] overflow-x-auto overflow-y-auto">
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
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={19} className="px-3 py-8 text-center text-gray-500">
                      Không có dữ liệu
                    </td>
                  </tr>
                ) : (
                  data.map((row, index) => {
                    // Convert date string to Date object nếu cần
                    const rowDate = typeof row.date === "string" ? new Date(row.date) : row.date
                    const dateStr = getDateKey(rowDate)
                    const isToday = dateStr === todayStr

                    // CPMess = TỔNG CHI PHÍ / SỐ MESS
                    const cpmess = row.messaging > 0 ? row.spend / row.messaging : null
                    // Số lead => Tác nghiệp mới
                    const totalLead = (row.newContactCount ?? 0)
                    // Số Order => Tác nghiệp chốt đơn
                    const totalOrder = (row.newOrderCount ?? 0)
                    // Tỉ lệ xin số = SỐ LEAD / SỐ MESS
                    const requestRate = totalLead > 0 && row.messaging > 0 ? (totalLead / row.messaging) * 100 : null
                    // CPL = TỔNG CHI PHÍ / SỐ LEAD
                    const cpl = totalLead > 0 ? row.spend / totalLead : null
                    // TỈ LỆ CHỐT = SỐ ORDER MỚI / SỐ LEAD MỚI
                    const closingRate =
                      totalLead > 0 && totalOrder > 0
                        ? (totalOrder / totalLead) * 100
                        : null
                    const aov =
                      totalOrder > 0 && row.newRevenue !== undefined
                        ? row.newRevenue / totalOrder
                        : null
                    const cpo =
                      totalOrder > 0 ? row.spend / totalOrder : null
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
                            "px-1.5 py-1.5 border-r border-line min-w-[100px] font-medium text-slate-700 text-[0.775rem]",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                          )}
                          style={{ position: "sticky", left: 0, zIndex: 2 }}
                        >
                          {formatDate(rowDate)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 border-r border-line min-w-[90px] font-medium text-slate-700 text-slate-600 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                          )}
                          style={{ position: "sticky", left: 100, zIndex: 2 }}
                        >
                          {getDayOfWeek(rowDate)}
                        </td>

                        {/* Marketing Section */}
                        {/* TỔNG CHI PHÍ */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l-0 border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(row.spend)}
                        </td>
                        {/* SỐ MESS */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumberSimple(row.messaging)}
                        </td>
                        {/* CPMess */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(cpmess)}
                        </td>
                        {/* CHECKOUT */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumberSimple(row.initiateCheckout)}
                        </td>
                        {/* PURCHASE */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumberSimple(row.purchase)}
                        </td>
                        {/* TỈ LỆ XIN SỐ */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[110px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(requestRate)}
                        </td>
                        {/* SALE Section */}
                        {/* SỐ LEAD */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l-2 border-gray-300 min-w-[90px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumberSimple((row.newContactCount ?? 0))}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[90px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(cpl)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(closingRate)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatNumberSimple((row.newOrderCount ?? 0))}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(aov)}
                        </td>

                        {/* HIỆU QUẢ Section */}
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l-2 border-gray-300 min-w-[90px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(cpo)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(row.newRevenue)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(row.oldRevenue)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[130px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatCurrency(totalRevenue)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
                            index % 2 === 0 ? "bg-white" : "bg-slate-50",
                            isToday && "bg-blue-50",
                          )}
                        >
                          {formatPercentage(cirNew)}
                        </td>
                        <td
                          className={clsx(
                            "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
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
