"use client"

import { useEffect, useState, useCallback } from "react"
import { getReportMarketing } from "@/features/report/services/report-service"
import type { TaskPerformanceResponse } from "@/features/report/types/TaskPerformance.type"
import { TaskPerformanceTable } from "../dashboard/components/TaskPerformanceTable"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import { LuRefreshCw } from "react-icons/lu"
import TimeFilter from "@/components/common/TimeFilter"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { formatLocalDateTime, startOfDay, startOfNextDay } from "@/lib/server/formatDate"
import {
  TaskPerformanceDateFilterType,
  TaskPerformanceRevenueType,
  DATE_FILTER_TYPE_OPTIONS,
  REVENUE_TYPE_OPTIONS,
  LIMIT_OPTIONS,
} from "@/features/report/enums/task-performance-filter.enum"
import { useTelesalesFlowsQuery } from "@/features/report/queries/task-performance.query"
import { OrderStatus } from "@/lib/shared/enums/order.enums"
import { ORDER_STATUS_CONFIG } from "@/lib/shared/enums/order-status-config"

// Default filter values
const DEFAULT_FILTERS = {
  dateFilterType: TaskPerformanceDateFilterType.HH_ARGIZEN, // 5
  orderStatus: "all_no_cancelled", // Tất cả (Không hủy)
  revenueType: TaskPerformanceRevenueType.TOTAL, // 1
  flowId: null as string | null, // Tất cả
  limit: 20, // 20
}

export default function TelesalesTaskMarketingPage() {
  const [data, setData] = useState<TaskPerformanceResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filter states
  const [dateFilterType, setDateFilterType] = useState<TaskPerformanceDateFilterType>(
    DEFAULT_FILTERS.dateFilterType,
  )
  const [orderStatus, setOrderStatus] = useState<string | null>(DEFAULT_FILTERS.orderStatus)
  const [revenueType, setRevenueType] = useState<TaskPerformanceRevenueType>(
    DEFAULT_FILTERS.revenueType,
  )
  const [flowId, setFlowId] = useState<string | null>(DEFAULT_FILTERS.flowId)
  const [limit, setLimit] = useState<number>(DEFAULT_FILTERS.limit)

  // Mặc định là hôm nay - giống logic TimeFilter khi preset là "today"
  // Backend range: [from, to) - from: start of day, to: start of next day (exclusive)
  const getTodayDates = () => {
    const now = new Date()
    const fromDate = startOfDay(now) // 00:00:00 hôm nay
    const toDate = startOfNextDay(now) // 00:00:00 ngày mai (exclusive)
    return { fromDate, toDate }
  }

  const [selectedPreset, setSelectedPreset] = useState<TimePreset>("today")
  const [selectedFromDate, setSelectedFromDate] = useState<Date | null>(() => {
    return getTodayDates().fromDate
  })
  const [selectedToDate, setSelectedToDate] = useState<Date | null>(() => {
    return getTodayDates().toDate
  })

  // Query flows
  const { data: flowsData } = useTelesalesFlowsQuery()

  // Prepare order status options
  const orderStatusOptions = [
    { value: null, label: "Tất cả" },
    { value: "all_no_cancelled", label: "Tất cả (Không hủy)" },
    ...Object.values(OrderStatus)
      .filter((status) => status !== OrderStatus.COMPLETED) // Remove COMPLETED
      .map((status) => ({
        value: status,
        label: ORDER_STATUS_CONFIG[status].label,
      })),
  ]

  // Prepare flow options
  type FlowOption = { value: string | null; label: string; id: string | null }
  const flowOptions: FlowOption[] = [
    { value: null, label: "Tất cả", id: null },
    ...(flowsData?.map((flow) => ({
      value: flow.id,
      label: flow.name,
      id: flow.id,
    })) || []),
  ]

  const fetchData = useCallback(
    async (fromDate: Date, toDate: Date) => {
      try {
        setIsLoading(true)
        setError(null)

        const result = await getReportMarketing({
          fromDate: formatLocalDateTime(fromDate),
          toDate: formatLocalDateTime(toDate),
          dateFilterType,
          orderStatus,
          revenueType,
          flowId,
          limit,
        })
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Có lỗi xảy ra")
      } finally {
        setIsLoading(false)
      }
    },
    [dateFilterType, orderStatus, revenueType, flowId, limit],
  )

  useEffect(() => {
    if (selectedFromDate && selectedToDate) {
      fetchData(selectedFromDate, selectedToDate)
    }
  }, [selectedFromDate, selectedToDate, fetchData])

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
        <div className="mb-3">
          <div className="mb-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2">
            {/* Filter 1: Kiểu lọc */}
            <DefaultSelectDropdown
              label='Kiểu lọc'
              options={DATE_FILTER_TYPE_OPTIONS}
              value={dateFilterType}
              onChange={(opt) => setDateFilterType(opt.value)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              placeholder="Kiểu lọc"
              className="w-full"
            />

            {/* Filter 3: Trạng thái giao hàng */}
            <DefaultSelectDropdown
              label='Trạng thái giao hàng'
              options={orderStatusOptions}
              value={orderStatus}
              onChange={(opt) => setOrderStatus(opt.value)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              placeholder="Trạng thái"
              className="w-full"
              allowClear={false}
            />

            {/* Filter 4: Doanh thu tổng */}
            <DefaultSelectDropdown
              label='Doanh thu tổng'
              options={REVENUE_TYPE_OPTIONS}
              value={revenueType}
              onChange={(opt) => setRevenueType(opt.value)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              placeholder="Doanh thu tổng"
              className="w-full"
            />

            {/* Filter 5: Sản phẩm */}
            <DefaultSelectDropdown<FlowOption>
              label='Sản phẩm'
              options={flowOptions}
              value={flowId}
              onChange={(opt) => opt && setFlowId(opt.value)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              placeholder="Sản phẩm"
              className="w-full"
            />

            {/* Filter 6: Giới hạn dòng */}
            <DefaultSelectDropdown<{ value: number; label: string }>
              options={LIMIT_OPTIONS}
              label='Giới hạn dòng'
              value={limit}
              onChange={(opt) => opt && setLimit(opt.value)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              placeholder="Giới hạn"
              className="w-full"
            />

            {/* Filter 2: Thời gian */}
            <div className="w-full [&>div>button]:!h-[32px] [&>div>button]:!px-2.5 [&>div>button]:!py-1.5 [&>div>button]:!text-[0.775rem] [&>div>button]:!gap-1.5 [&>div>button_.w-4]:!w-3.5 [&>div>button_.h-4]:!h-3.5 [&>div>button]:!bg-white [&>div>button]:!text-gray-700 [&>div>button]:!border-gray-300 [&>div>button]:hover:!bg-gray-50 [&>div>button.bg-blue-50]:!bg-gray-900 [&>div>button.bg-blue-50]:!text-white [&>div>button.bg-blue-50]:!border-gray-900 [&>div>button.bg-blue-50]:hover:!bg-gray-800">
              <TimeFilter
                selectedPreset={selectedPreset}
                selectedFromDate={selectedFromDate}
                selectedToDate={selectedToDate}
                onTimeRangeChange={handleTimeRangeChange}
                containerClassName="w-full"
                position="right"
              />
            </div>
          </div>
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
        {error ? (
          <div className="rounded-df border border-line bg-white p-8">
            <div className="text-center text-red-500">
              <p className="text-sm">{error}</p>
            </div>
          </div>
        ) : isLoading ? (
          <div className="rounded-df border border-line bg-white p-8">
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-gray-500">Đang tải dữ liệu...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {data?.users && data.users.length > 0 ? (
              <div className="rounded-df border border-line bg-white p-3">
                <TaskPerformanceTable users={data.users} isLoading={false} />
              </div>
            ) : (
              <div className="rounded-df border border-line bg-white p-8">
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
