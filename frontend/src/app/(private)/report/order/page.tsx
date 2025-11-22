"use client"

import { getOrderDashboard, GetOrderDashboardParams } from "@/features/orders"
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
import { LuDollarSign, LuShoppingCart } from "react-icons/lu"
import OrderDashboardData from "./OrderDashboardData"
import StatCard from "./StatCard"

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
)

function OrderDashboardPageSkeleton() {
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
            </div>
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

export default function OrderDashboard() {
  const [reportParams, setReportParams] = useState<GetOrderDashboardParams | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: reportParams
      ? [
          "orders",
          "dashboard",
          reportParams.fromDate,
          reportParams.toDate,
        ]
      : ["orders", "dashboard", "default"],
    queryFn: async () => {
      return getOrderDashboard(reportParams || undefined)
    },
    ...queryClientParams,
  })

  if (isLoading) {
    return <OrderDashboardPageSkeleton />
  }

  if (error || !data) {
    return (
      <div className="p-content">
        <div className="rounded-df border border-red-200 text-sm bg-red-50 p-3 text-red-700">
          Không thể tải dữ liệu báo cáo đơn hàng
        </div>
      </div>
    )
  }

  if (!data) {
    return null
  }

  const orderCountTrend = calculateTrend(
    data.summary.today.orderCount,
    data.summary.yesterday.orderCount,
  )
  const amountTrend = calculateTrend(
    data.summary.today.totalAmount,
    data.summary.yesterday.totalAmount,
  )
  const weekOrderTrend = calculateTrend(
    data.summary.thisWeek.orderCount,
    data.summary.previousWeek.orderCount,
  )
  const weekAmountTrend = calculateTrend(
    data.summary.thisWeek.totalAmount,
    data.summary.previousWeek.totalAmount,
  )

  const formattedTodayAmount = formatViCurrency(data.summary.today.totalAmount)
  const formattedWeekCurrentAmount = formatViCurrency(data.summary.thisWeek.totalAmount)

  const handleReportParamsChange = (payload: GetOrderDashboardParams) => {
    setReportParams(payload)
  }

  return (
    <div className="w-full">
      {/* Thanh nhỏ hiển thị số liệu đơn hàng (cao ~50px) */}
      <div className="grid grid-cols-3 w-full bg-white border-b border-line shadow px-4 py-content gap-6">
        {[
          {
            label: "Hôm nay",
            orderCount: data.summary.today.orderCount,
            amount: formattedTodayAmount,
            orderTrend: orderCountTrend,
            amountTrend: amountTrend,
          },
          {
            label: "Tuần này",
            orderCount: data.summary.thisWeek.orderCount,
            amount: formattedWeekCurrentAmount,
            orderTrend: weekOrderTrend,
            amountTrend: weekAmountTrend,
          },
          {
            label: "Tháng này",
            orderCount: data.summary.thisMonth.orderCount,
            amount: formatViCurrency(data.summary.thisMonth.totalAmount),
            orderTrend: calculateTrend(
              data.summary.thisMonth.orderCount,
              data.summary.previousMonth.orderCount,
            ),
            amountTrend: calculateTrend(
              data.summary.thisMonth.totalAmount,
              data.summary.previousMonth.totalAmount,
            ),
          },
        ].map((item, idx) => (
          <div
            key={idx}
            className={`flex items-center justify-between flex-1 ${idx !== 0 ? "pl-6 border-l border-gray-200" : ""}`}
          >
            {/* Label */}
            <span className="text-[0.775rem] text-gray-500 font-semibold whitespace-nowrap">
              {item.label}
            </span>

            {/* Giá trị + trend */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-800 whitespace-nowrap">
                {item.amount}
              </span>
              {item.amountTrend && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${item.amountTrend.isPositive ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                    }`}
                >
                  {item.amountTrend.isPositive ? (
                    <FiTrendingUp className="h-3 w-3" />
                  ) : (
                    <FiTrendingDown className="h-3 w-3" />
                  )}
                  {item.amountTrend.value.toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="p-content bg-slate-50">
        <div className="grid grid-cols-4 gap-3 h-[250px]">
          {/* Card 1: Tổng đơn hàng hôm nay */}
          <StatCard
            className="h-full"
            title="Tổng đơn hàng hôm nay"
            value={data.summary.today.orderCount.toLocaleString()}
            icon={LuShoppingCart}
            primaryLabel="Hôm qua"
            primaryValue={data.summary.yesterday.orderCount.toLocaleString()}
            secondaryLabel="Xu hướng đơn hàng"
            secondaryValue={orderCountTrend}
            color="blue"
          />
          
          {/* Card 2: Số tiền trong ngày và hôm qua */}
          <StatCard
            className="h-full"
            title="Tổng giá trị hôm nay"
            value={formattedTodayAmount}
            icon={LuDollarSign}
            primaryLabel="Hôm qua"
            primaryValue={formatViCurrency(data.summary.yesterday.totalAmount)}
            secondaryLabel="Xu hướng giá trị"
            secondaryValue={amountTrend}
            color="emerald"
          />
          
          {/* Card 3: Đơn hàng tuần này và tuần trước */}
          <StatCard
            className="h-full"
            title="Đơn hàng tuần này"
            value={data.summary.thisWeek.orderCount.toLocaleString()}
            icon={LuShoppingCart}
            primaryLabel="Tuần trước"
            primaryValue={data.summary.previousWeek.orderCount.toLocaleString()}
            secondaryLabel="Xu hướng đơn hàng"
            secondaryValue={weekOrderTrend}
            color="indigo"
          />
          
          {/* Card 4: Số tiền tuần này và tuần trước */}
          <StatCard
            className="h-full"
            title="Tổng giá trị tuần này"
            value={formattedWeekCurrentAmount}
            icon={LuDollarSign}
            primaryLabel="Tuần trước"
            primaryValue={formatViCurrency(data.summary.previousWeek.totalAmount)}
            secondaryLabel="Xu hướng giá trị"
            secondaryValue={weekAmountTrend}
            color="blue"
          />
        </div>

        <OrderDashboardData
          dashboardData={data}
          isLoadingDashboard={isLoading}
          onReportParamsChange={handleReportParamsChange}
        />
      </div>
    </div>
  )
}

