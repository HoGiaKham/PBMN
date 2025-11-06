"use client"

import { formatViCurrency, httpRequest, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { LuCalendar, LuDollarSign, LuTrendingUp } from "react-icons/lu"
import StatCard from "../StatCard"
import AdSpendData from "./AdSpendData"

interface AdSpendDashboardData {
  today: number
  yesterday: number
  lastWeek: number
}

async function getAdSpendDashboard(): Promise<AdSpendDashboardData> {
  return httpRequest("/report/ad-spend/dashboard", { method: "GET" })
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
  const { data, isLoading, error } = useQuery<AdSpendDashboardData>({
    queryKey: ["report", "ad-spend", "dashboard"],
    queryFn: getAdSpendDashboard,
    ...queryClientParams,
    refetchInterval: 600000,
  })

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-lg border p-5 bg-gray-50 animate-pulse">
            <div className="h-12 w-12 rounded-lg bg-gray-200 mb-4" />
            <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-8 w-32 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="rounded-lg border p-3 bg-red-50 border-red-200">
        <p className="text-red-700">Không thể tải dữ liệu báo cáo</p>
      </div>
    )
  }

  const todayTrend = calculateTrend(data.today, data.yesterday)
  const yesterdayTrend = calculateTrend(data.yesterday, data.lastWeek / 7)

  return (
    <div className="grid grid-cols-[280px_1fr] gap-4 p-4 bg-white rounded-lg border border-line">
      <div className="flex flex-col gap-3 min-w-0">
        <StatCard
          title="Chi phí hôm nay"
          value={formatViCurrency(data.today)}
          icon={LuDollarSign}
          trend={todayTrend}
          color="blue"
        />
        <StatCard
          title="Chi phí hôm qua"
          value={formatViCurrency(data.yesterday)}
          icon={LuCalendar}
          trend={yesterdayTrend}
          color="green"
        />
        <StatCard
          title="Chi phí tuần trước"
          value={formatViCurrency(data.lastWeek)}
          icon={LuTrendingUp}
          color="purple"
        />
      </div>
      <div className="min-w-0 flex flex-col">
        <AdSpendData />
      </div>
    </div>
  )
}
