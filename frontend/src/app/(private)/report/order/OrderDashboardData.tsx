"use client"

import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import type { GetOrderDashboardParams, OrderDashboardResponse } from "@/features/orders"
import { LOCALE } from "@/lib/constants"
import { formatViCurrency } from "@/lib/server"
import { useMemo, useState, useEffect } from "react"
import TimeFilter from "../../../../components/common/TimeFilter"
import { Line } from "react-chartjs-2"
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js"

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
)

type OrderDashboardDataProps = {
  dashboardData?: OrderDashboardResponse | null
  isLoadingDashboard?: boolean
  onReportParamsChange?: (payload: GetOrderDashboardParams) => void
}

function getDefaultDateRange() {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const currentDay = now.getDay()
  const diff = currentDay === 0 ? -6 : 1 - currentDay
  start.setDate(start.getDate() + diff) // Monday of this week

  const end = new Date(now)
  end.setHours(23, 59, 59, 999)

  return {
    from: start,
    to: end,
  }
}

export default function OrderDashboardData({
  dashboardData,
  isLoadingDashboard,
  onReportParamsChange,
}: OrderDashboardDataProps = {}) {
  const defaultRange = useMemo(() => getDefaultDateRange(), [])

  const [timePreset, setTimePreset] = useState<TimePreset>("week")
  const [fromDate, setFromDate] = useState<Date | null>(defaultRange.from)
  const [toDate, setToDate] = useState<Date | null>(defaultRange.to)

  const reportPayload = useMemo(() => {
    if (!fromDate || !toDate) {
      return null
    }

    return {
      fromDate: fromDate.toISOString().split("T")[0],
      toDate: toDate.toISOString().split("T")[0],
    }
  }, [fromDate, toDate])

  useEffect(() => {
    if (reportPayload) {
      onReportParamsChange?.(reportPayload)
    }
  }, [reportPayload, onReportParamsChange])

  const trendData = useMemo(() => dashboardData?.trend ?? [], [dashboardData])

  const chartLabels = useMemo(() => {
    return trendData.map((item) => {
      const date = new Date(item.date)
      return date.toLocaleDateString(LOCALE, { day: "2-digit", month: "2-digit" })
    })
  }, [trendData])

  const orderChartData = useMemo(() => {
    const orderValues = trendData.map((item) => item.orderCount)

    return {
      labels: chartLabels,
      datasets: [
        {
          label: "Số đơn hàng",
          data: orderValues,
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.1)",
          borderWidth: 2,
          fill: true,
          tension: 0.4,
        },
      ],
    }
  }, [trendData, chartLabels])

  const amountChartData = useMemo(() => {
    const amountValues = trendData.map((item) => item.totalAmount)

    return {
      labels: chartLabels,
      datasets: [
        {
          label: "Tổng giá trị",
          data: amountValues,
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          borderWidth: 2,
          fill: true,
          tension: 0.4,
        },
      ],
    }
  }, [trendData, chartLabels])

  const orderChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: "top" as const,
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const value = context.parsed.y ?? 0
              return `Số đơn hàng: ${value.toLocaleString(LOCALE)} đơn`
            },
          },
        },
      },
      scales: {
        y: {
          type: "linear" as const,
          display: true,
          position: "left" as const,
          title: {
            display: true,
            text: "Số đơn hàng",
          },
          ticks: {
            callback: function (value: any) {
              return value.toLocaleString(LOCALE)
            },
          },
        },
        x: {
          display: true,
          grid: { color: "rgba(148, 163, 184, 0.25)" },
        },
      },
    }),
    [],
  )

  const amountChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: "top" as const,
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const value = context.parsed.y ?? 0
              return `Tổng giá trị: ${formatViCurrency(value)}`
            },
          },
        },
      },
      scales: {
        y: {
          type: "linear" as const,
          display: true,
          position: "left" as const,
          title: {
            display: true,
            text: "Tổng giá trị",
          },
          ticks: {
            callback: function (value: any) {
              return formatViCurrency(value)
            },
          },
        },
        x: {
          display: true,
          grid: { color: "rgba(148, 163, 184, 0.25)" },
        },
      },
    }),
    [],
  )

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    setFromDate(from)
    setToDate(to)
  }

  return (
    <div className="mt-4 flex h-full min-w-0 flex-col p-4 bg-white border border-line rounded-md">
      <div className="mb-3 flex flex-col gap-3 md:flex-row items-end md:justify-between">
        <div className="flex-1 flex items-center gap-3">
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-4">
          {/* Chart 1: Số đơn hàng */}
          <div className="overflow-hidden rounded-lg border border-line bg-white">
            <div className="p-5">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Biểu đồ số đơn hàng</h3>
              {isLoadingDashboard ? (
                <div className="h-[400px] flex items-center justify-center">
                  <div className="text-gray-500">Đang tải dữ liệu...</div>
                </div>
              ) : trendData.length === 0 ? (
                <div className="h-[400px] flex items-center justify-center">
                  <div className="text-gray-500">Không có dữ liệu trong khoảng thời gian này</div>
                </div>
              ) : (
                <div className="h-[400px]">
                  <Line data={orderChartData} options={orderChartOptions} />
                </div>
              )}
            </div>
          </div>

          {/* Chart 2: Tổng giá trị */}
          <div className="overflow-hidden rounded-lg border border-line bg-white">
            <div className="p-5">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Biểu đồ tổng giá trị</h3>
              {isLoadingDashboard ? (
                <div className="h-[400px] flex items-center justify-center">
                  <div className="text-gray-500">Đang tải dữ liệu...</div>
                </div>
              ) : trendData.length === 0 ? (
                <div className="h-[400px] flex items-center justify-center">
                  <div className="text-gray-500">Không có dữ liệu trong khoảng thời gian này</div>
                </div>
              ) : (
                <div className="h-[400px]">
                  <Line data={amountChartData} options={amountChartOptions} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
