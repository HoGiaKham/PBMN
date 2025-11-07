"use client"

import { formatViCurrency, httpRequest, queryClientParams } from "@/lib/server"
import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { LuCalendar, LuDollarSign, LuTrendingUp } from "react-icons/lu"
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js"
import AdSpendData from "./AdSpendData"
import StatCard from "./StatCard"
import StatCardSmall from "./StatCardSmall"
import { SparklineSpendChart } from "./SparklineSpendChart"
import {
  type AdSpendReportRequest,
  AdSpendReportResponse,
  AdSpendChannelReportResponse,
  getAdSpendReportByUser,
  getAdSpendReportByChannel,
} from "@/features/report/services/report-service"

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

  const {
    data: adSpendChannelReport,
    isLoading: isLoadingChannelReport,
  } = useQuery<AdSpendChannelReportResponse | null>({
    queryKey: reportParams
      ? [
        "report",
        "ad-spend",
        "channels",
        reportParams.fromDate.toISOString(),
        reportParams.toDate.toISOString(),
        reportParams.userIds?.join("-") ?? "all-users",
        reportParams.adChannelIds?.join("-") ?? "all-channels",
      ]
      : ["report", "ad-spend", "channels", "no-params"],
    enabled: Boolean(reportParams),
    ...queryClientParams,
    queryFn: async () => {
      if (!reportParams) return null
      return getAdSpendReportByChannel(reportParams)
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
    <div className="space-y-4">
      <div className="grid grid-cols-[450px_1fr] gap-3 h-[500px]">
        <div className="flex flex-col gap-3">
          <div className="flex flex-1 gap-3">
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
            {/* <StatCardSmall
              className="flex-1"
              title="Chi phí tháng này"
              value={formattedMonthCurrent}
              previousLabel="Tháng trước"
              previousValue={formattedMonthPrevious}
              icon={LuCalendar}
              trend={monthTrend}
              color="green"
            /> */}
          </div>
          <div className="flex-[2]">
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
        channelReportData={adSpendChannelReport}
        isLoadingUserReport={isLoadingReport}
        isLoadingChannelReport={isLoadingChannelReport}
        onReportParamsChange={handleReportParamsChange}
      />
    </div>
  )
}
