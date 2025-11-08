"use client"

import { type AdSpendReportRequest, AdSpendReportResponse, getAdSpendReportByUser } from "@/features/report/services/report-service"
import { formatViCurrency, httpRequest, queryClientParams } from "@/lib/server"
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
import { useMemo, useState } from "react"
import { LuDollarSign, LuTrendingUp } from "react-icons/lu"
import AdSpendData from "./AdSpendData"
import { SparklineSpendChart } from "./SparklineSpendChart"
import StatCard from "./StatCard"
import StatCardSmall from "./StatCardSmall"
import { FiTrendingDown, FiTrendingUp } from "react-icons/fi"

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
)

interface AdSpendDashboardData {
  today: number
  yesterday: number
  thisWeek: number
  previousWeek: number
  thisMonth: number
  previousMonth: number
}

function buildDashboardRequestPayload() {
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 6)

  return {
    fromDate: start.toISOString().split("T")[0],
    toDate: end.toISOString().split("T")[0],
  }
}

async function getAdSpendDashboard(payload: { fromDate: string; toDate: string }): Promise<AdSpendDashboardData> {
  return httpRequest("/report/ad-spend/dashboard", {
    method: "POST",
    body: payload,
  })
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
  const dashboardPayload = useMemo(() => buildDashboardRequestPayload(), [])
  const [reportParams, setReportParams] = useState<AdSpendReportRequest | null>(null)

  const { data, isLoading, error } = useQuery<AdSpendDashboardData>({
    queryKey: [
      "report",
      "ad-spend",
      "dashboard",
      dashboardPayload.fromDate,
      dashboardPayload.toDate,
    ],
    queryFn: () => getAdSpendDashboard(dashboardPayload),
    ...queryClientParams,
    refetchInterval: 600000,
  })

  const {
    data: adSpendReport,
    isLoading: isLoadingReport,
  } = useQuery<AdSpendReportResponse | null>({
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
    return (
      <div className="flex flex-col gap-4 xl:flex-row">
        <div className="flex w-full flex-col gap-4 xl:max-w-[420px]">
          <div className="rounded-3xl border border-blue-100/60 bg-blue-50/80 p-6 shadow-sm">
            <div className="h-4 w-32 animate-pulse rounded bg-blue-200/70" />
            <div className="mt-4 h-10 w-40 animate-pulse rounded bg-white/80" />
            <div className="mt-6 grid grid-cols-1 gap-3">
              {[1, 2].map((id) => (
                <div
                  key={id}
                  className="h-24 rounded-2xl border border-blue-100/60 bg-white/70 shadow-inner animate-pulse"
                />
              ))}
            </div>
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="min-h-[420px] w-full rounded-3xl border border-line bg-white p-4">
            <div className="h-full w-full animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-red-700">
        Không thể tải dữ liệu báo cáo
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
          { label: "Hôm nay", current: formattedToday, previous: formattedYesterday, trend: dayTrend },
          { label: "Tuần này", current: formattedWeekCurrent, previous: formattedWeekPrevious, trend: weekTrend },
          { label: "Tháng này", current: formattedMonthCurrent, previous: formattedMonthPrevious, trend: monthTrend },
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

      <div className="space-y-4 p-content bg-slate-50">
        <div className="grid grid-cols-[400px_350px_1fr] gap-3 h-[250px]">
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
      </div>
    </div>
  )
}
