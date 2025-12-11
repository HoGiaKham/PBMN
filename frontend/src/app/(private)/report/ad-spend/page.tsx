"use client"

import {
  getAdSpendDashboard,
  getAdSpendReportByUser,
} from "@/features/report/services/report-service"
import type {
  AdSpendDashboardData,
  AdSpendReportRequest,
  AdSpendReportResponse,
} from "@/features/report/types/AdSpend.type"
import { formatViCurrency, queryClientParams } from "@/lib/server"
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
import { useState } from "react"
import { FiTrendingDown, FiTrendingUp } from "react-icons/fi"
import { LuDollarSign, LuTrendingUp } from "react-icons/lu"
import AdSpendData from "./AdSpendData"
import DailyRevenueTable from "./DailyRevenueTable"
import { SparklineSpendChart } from "./SparklineSpendChart"
import StatCard from "./StatCard"
import StatCardSmall from "./StatCardSmall"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

function AdSpendPageSkeleton() {
  return (
    <div className="w-full">
      <div className="grid w-full grid-cols-3 border-b border-line bg-white px-4 py-content shadow">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className={`flex flex-1 items-center justify-between px-5 ${idx !== 0 ? "border-l border-gray-200" : ""}`}
          >
            <span className="h-4 w-20 animate-pulse rounded bg-slate-200/80" />
            <div className="flex items-center gap-2">
              <span className="h-5 w-24 animate-pulse rounded bg-slate-200/80" />
              <span className="h-6 w-16 animate-pulse rounded-full bg-slate-200/80" />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4 bg-slate-50 p-content">
        <div className="grid h-[252px] grid-cols-[400px_350px_1fr] gap-3">
          <div className="flex-1">
            <div className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
              <span className="h-4 w-32 animate-pulse rounded bg-slate-200/80" />
              <span className="mt-4 h-10 w-48 animate-pulse rounded bg-slate-200/70" />
              <div className="mt-auto space-y-3 pt-6">
                <span className="h-4 w-24 animate-pulse rounded bg-slate-200/80" />
                <span className="h-10 w-full animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          </div>
          <div className="flex-1">
            <div className="flex h-full flex-col rounded-lg border border-line bg-white p-5">
              <span className="h-4 w-32 animate-pulse rounded bg-slate-200/80" />
              <span className="mt-4 h-10 w-40 animate-pulse rounded bg-slate-200/70" />
              <div className="mt-auto space-y-3 pt-6">
                <span className="h-4 w-24 animate-pulse rounded bg-slate-200/80" />
                <span className="h-8 w-32 animate-pulse rounded-full bg-slate-100" />
              </div>
            </div>
          </div>
          <div className="flex flex-1 flex-col">
            <div className="flex-1 rounded-lg border border-dashed border-blue-200 bg-blue-50/60 p-4">
              <div className="h-full w-full animate-pulse rounded-lg bg-blue-100/80" />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-white p-5">
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
              <span className="h-10 w-[280px] animate-pulse rounded bg-slate-200/80" />
              <span className="h-10 w-[220px] animate-pulse rounded bg-slate-200/80" />
            </div>
            <span className="h-4 w-48 animate-pulse rounded bg-slate-200/80" />
          </div>
          <div className="overflow-hidden rounded-lg border border-dashed border-slate-200">
            <div className="h-[320px] w-full animate-pulse bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  )
}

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
  const [reportParams, setReportParams] = useState<AdSpendReportRequest | null>(null)

  const { data, isLoading, error } = useQuery<AdSpendDashboardData>({
    queryKey: ["report", "ad-spend", "dashboard"],
    queryFn: () => getAdSpendDashboard({ fromDate: new Date(), toDate: new Date() }),
    ...queryClientParams,
  })

  const { data: adSpendReport, isLoading: isLoadingReport } =
    useQuery<AdSpendReportResponse | null>({
      queryKey: reportParams
        ? [
            "report",
            "ad-spend",
            "users",
            reportParams.fromDate.toISOString(),
            reportParams.toDate.toISOString(),
            reportParams.userIds?.join("-") ?? "all-users",
            reportParams.adChannelIds?.join("-") ?? "all-channels",
            "summary",
          ]
        : ["report", "ad-spend", "users", "no-params"],
      enabled: Boolean(reportParams),
      ...queryClientParams,
      queryFn: async () => {
        if (!reportParams) return null
        return getAdSpendReportByUser(reportParams)
      },
    })

  if (isLoading) {
    return <AdSpendPageSkeleton />
  }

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

  const sparklineTotals = adSpendReport?.totals ?? []
  const sparklineLabels = sparklineTotals.map((item) => item.date)
  const sparklineValues = sparklineTotals.map((item) => item.spend)
  const hasSparklineData = sparklineValues.length > 0

  const dayTrend = calculateTrend(data.today, data.yesterday)
  const weekTrend = calculateTrend(data.thisWeek, data.previousWeek)
  const monthTrend = calculateTrend(data.thisMonth, data.previousMonth)

  const formattedToday = formatViCurrency(data.today)
  const formattedYesterday = formatViCurrency(data.yesterday)
  const formattedWeekCurrent = formatViCurrency(data.thisWeek)
  const formattedWeekPrevious = formatViCurrency(data.previousWeek)
  const formattedMonthCurrent = formatViCurrency(data.thisMonth)
  const formattedMonthPrevious = formatViCurrency(data.previousMonth)
  const handleReportParamsChange = (payload: AdSpendReportRequest) => {
    setReportParams(payload)
  }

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
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    item.trend.isPositive ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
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

      <div className="space-y-4 p-content bg-slate-50">
        <div className="grid grid-cols-[400px_350px_1fr] gap-3 h-[252px]">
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
          <div className="flex flex-1 flex-col">
            <div className="flex-1 rounded-lg border border-dashed border-blue-200 bg-blue-50/60 p-4">
              {hasSparklineData ? (
                <SparklineSpendChart labels={sparklineLabels} values={sparklineValues} />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-blue-700">
                  Không có dữ liệu xu hướng trong khoảng thời gian này
                </div>
              )}
            </div>
          </div>
        </div>

        <AdSpendData
          userReportData={adSpendReport}
          isLoadingUserReport={isLoadingReport}
          onReportParamsChange={handleReportParamsChange}
        />

        {/* Daily Revenue Table */}
        <DailyRevenueTable />
      </div>
    </div>
  )
}
