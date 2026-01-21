"use client"

import { getAdSpendDashboard } from "@/features/report/services/report-service"
import type { AdSpendDashboardData } from "@/features/report/types/AdSpend.type"
import { formatViCurrency, queryClientParams } from "@/lib/server"
import { formatLocalDateTime } from "@/lib/server/formatDate"
import { useQuery } from "@tanstack/react-query"
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from "chart.js"
import { FiTrendingDown, FiTrendingUp } from "react-icons/fi"
import { LuDollarSign, LuTrendingUp } from "react-icons/lu"
import AdSpendData from "./AdSpendData"
import DailyRevenueTable from "./DailyRevenueTable"
import StatCard from "./StatCard"
import StatCardSmall from "./StatCardSmall"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)


function calculateTrend(
  current: number,
  previous: number,
): { value: number; isPositive: boolean } | undefined {
  if (previous === 0) return undefined
  const change = ((current - previous) / previous) * 100
  return {
    value: Math.abs(change),
    isPositive: change >= 0,
  }
}

export default function AdSpend() {
  const { data, error } = useQuery<AdSpendDashboardData>({
    queryKey: ["report", "ad-spend", "dashboard"],
    queryFn: () =>
      getAdSpendDashboard({
        fromDate: formatLocalDateTime(new Date()),
        toDate: formatLocalDateTime(new Date()),
      }),
    ...queryClientParams,
  })

  if (error || !data) {
    return (
      <div className="p-content">
        <div className="rounded-df border border-red-200 text-sm bg-red-50 p-3 text-red-700">
          Không thể tải dữ liệu báo cáo
        </div>
      </div>
    )
  }

  if (!data) {
    return null
  }

  const dayTrend = calculateTrend(data.today, data.yesterday)
  const weekTrend = calculateTrend(data.thisWeek, data.previousWeek)
  const monthTrend = calculateTrend(data.thisMonth, data.previousMonth)

  const formattedToday = formatViCurrency(data.today)
  const formattedYesterday = formatViCurrency(data.yesterday)
  const formattedWeekCurrent = formatViCurrency(data.thisWeek)
  const formattedWeekPrevious = formatViCurrency(data.previousWeek)
  const formattedMonthCurrent = formatViCurrency(data.thisMonth)
  const formattedMonthPrevious = formatViCurrency(data.previousMonth)

  return (
    <div className="w-full">
      {/* Thanh nhỏ hiển thị chi phí quảng cáo (cao ~50px) */}
      <div className="grid grid-cols-3 w-full bg-white border-b border-line shadow px-4 py-content">
        {[
          {
            label: "Hôm nay",
            current: formattedToday,
            previous: formattedYesterday,
            trend: dayTrend,
          },
          {
            label: "Tuần này",
            current: formattedWeekCurrent,
            previous: formattedWeekPrevious,
            trend: weekTrend,
          },
          {
            label: "Tháng này",
            current: formattedMonthCurrent,
            previous: formattedMonthPrevious,
            trend: monthTrend,
          },
        ].map((item, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-between flex-1 px-5 ${idx !== 0 ? "border-l border-gray-200" : ""}`}
          >
            {/* Label */}
            <span className="text-[0.775rem] text-gray-500 font-semibold whitespace-nowrap">
              {item.label}
            </span>

            {/* Giá trị + trend */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-800 whitespace-nowrap">
                {item.current}
              </span>
              {item.trend ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${item.trend.isPositive ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                    }`}
                  title={`So với trước: ${item.previous}`}
                >
                  {item.trend.isPositive ? (
                    <FiTrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <FiTrendingDown className="h-3.5 w-3.5" />
                  )}
                  {item.trend.value.toFixed(1)}%
                </span>
              ) : (
                <span className="text-xs text-gray-400">-</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3 p-content bg-slate-50">
        {/* Tổng chi phí tính theo ngày */}
        <DailyRevenueTable />

        <div className="grid grid-cols-[400px_350px] gap-3 h-[252px]">
          <div className="flex-1">
            <StatCard
              className="h-full"
              title="Chi phí tổng hôm nay"
              value={formattedToday}
              icon={LuDollarSign}
              primaryLabel="Hôm qua"
              primaryValue={formattedYesterday}
              secondaryLabel="Xu hướng chi phí"
              secondaryValue={dayTrend}
              color="indigo"
            />
          </div>
          <div className="flex-1">
            <StatCardSmall
              className="flex-1"
              title="Chi phí tuần này"
              value={formattedWeekCurrent}
              previousLabel="Tuần trước"
              previousValue={formattedWeekPrevious}
              icon={LuTrendingUp}
              trend={weekTrend}
              color="indigo"
            />
          </div>
        </div>
        
        {/* Tổng chi phí tính theo nhân viên */}
        <AdSpendData />

      </div>
    </div>
  )
}
