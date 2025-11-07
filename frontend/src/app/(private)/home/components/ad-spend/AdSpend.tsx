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
import StatCard1 from "../StatCard1"
import { SparklineSpendChart } from "./SparklineSpendChart"
import AccountSpendChart from "./AccountSpendChart"
import { AdSpendReportUser } from "@/features/report/services/report-service"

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
  const [selectedUserReport, setSelectedUserReport] = useState<AdSpendReportUser | undefined>()
  const [showAccountDashboard, setShowAccountDashboard] = useState(false)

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

  const weekTrend = calculateTrend(data.thisWeek, data.previousWeek)
  const monthTrend = calculateTrend(data.thisMonth, data.previousMonth)

  const formattedToday = formatViCurrency(data.today)
  const formattedYesterday = formatViCurrency(data.yesterday)
  const formattedWeekCurrent = formatViCurrency(data.thisWeek)
  const formattedWeekPrevious = formatViCurrency(data.previousWeek)
  const formattedMonthCurrent = formatViCurrency(data.thisMonth)
  const formattedMonthPrevious = formatViCurrency(data.previousMonth)

  const handleSelectedUserChange = (userId: number | null) => {
    if (userId === null) {
      setShowAccountDashboard(false)
      setSelectedUserReport(undefined)
    }
  }

  const handleSelectedUserReportChange = (report: AdSpendReportUser | undefined) => {
    setSelectedUserReport(report)
    if (!report || !report.accounts || report.accounts.length === 0) {
      setShowAccountDashboard(false)
    }
  }

  const canToggleDashboard = Boolean(
    selectedUserReport && selectedUserReport.accounts && selectedUserReport.accounts.length > 0,
  )

  const accountChartAccounts =
    selectedUserReport?.accounts?.map((acc) => ({
      accountId: acc.accountId,
      accountName: acc.accountName,
      accountProviderId: acc.accountProviderId,
      totalSpend: acc.totalSpend,
    })) ?? []

  const selectedUserLabel = selectedUserReport
    ? selectedUserReport.fullName || `User ${selectedUserReport.userId}`
    : "Chưa chọn user"

  return (
    <div className="grid grid-cols-[2fr_4fr] gap-3">
      <div className="flex flex-col gap-3 h-[800px]">
        <div className="flex flex-col gap-6 rounded-md border border-blue-100 bg-blue-50 p-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-500">
                Chi phí tổng
              </p>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-semibold text-slate-800 shadow-sm">
                  <LuDollarSign className="h-4 w-4 text-blue-500" />
                  Hôm nay
                  <span className="font-bold text-slate-900">{formattedToday}</span>
                </span>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-slate-600">
                  <LuCalendar className="h-4 w-4 text-slate-500" />
                  Hôm qua
                  <span className="font-semibold text-slate-700">{formattedYesterday}</span>
                </span>
              </div>
            </div>
            <div className="h-[80px] w-full sm:w-[240px] md:w-[200px]">
              <SparklineSpendChart />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <StatCard1
              title="Chi phí tuần này"
              value={formattedWeekCurrent}
              previousLabel="Tuần trước"
              previousValue={formattedWeekPrevious}
              icon={LuTrendingUp}
              trend={weekTrend}
              color="white"
            />
            <StatCard1
              title="Chi phí tháng này"
              value={formattedMonthCurrent}
              previousLabel="Tháng trước"
              previousValue={formattedMonthPrevious}
              icon={LuCalendar}
              trend={monthTrend}
              color="white"
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col rounded-md border border-line bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Dashboard tài khoản quảng cáo
              </p>
              <p className="text-base font-semibold text-slate-800">{selectedUserLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowAccountDashboard((prev) => !prev)}
              disabled={!canToggleDashboard}
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-white hover:border-blue-300 hover:bg-blue-50 text-blue-700"
            >
              {showAccountDashboard ? "Ẩn dashboard" : "Hiển thị dashboard"}
            </button>
          </div>

          <div className="mt-4 flex-1 rounded-xl border border-dashed border-blue-200 bg-blue-50/60 p-4">
            {showAccountDashboard && canToggleDashboard ? (
              <AccountSpendChart
                accounts={accountChartAccounts}
                title={`Top 20 Accounts - ${selectedUserLabel}`}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-blue-700">
                {canToggleDashboard
                  ? "Nhấn " + (showAccountDashboard ? "ẩn" : "hiển thị") + " để xem dashboard"
                  : "Vui lòng chọn user có dữ liệu chi phí để xem dashboard"}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="min-w-0 flex flex-col rounded-md border border-line bg-white p-4 h-[800px]">
        <AdSpendData
          onSelectedUserReportChange={handleSelectedUserReportChange}
          onSelectedUserChange={handleSelectedUserChange}
        />
      </div>
    </div>
  )
}
