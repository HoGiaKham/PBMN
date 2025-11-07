"use client"

import { formatViCurrency, httpRequest, queryClientParams } from "@/lib/server"
import { useMemo } from "react"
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
import { Line } from "react-chartjs-2"
import AdSpendData from "./AdSpendData"
import StatCard1 from "../StatCard1"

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

  const mockDailySpendData = useMemo(() => {
    const labels = [
      "01/11",
      "02/11",
      "03/11",
      "04/11",
      "05/11",
      "06/11",
      "07/11",
    ]

    const dataset = [
      16500000,
      17250000,
      15400000,
      18950000,
      21000000,
      19800000,
      22250000,
    ]

    return {
      labels,
      datasets: [
        {
          label: "Chi phí theo ngày",
          data: dataset,
          fill: true,
          borderColor: "#2563eb",
          backgroundColor: "#5470DE",
          pointBackgroundColor: "#1d4ed8",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          tension: 0.35,
          borderWidth: 3,
        },
      ],
    }
  }, [])

  const mockTrendOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    elements: {
      line: {
        tension: 0.4, // bo tròn nhẹ
        borderWidth: 2,
      },
      point: {
        radius: 0, // không hiện điểm
        hoverRadius: 0,
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: { enabled: false }, // hoặc true nếu muốn hover xem giá trị
    },
    scales: {
      x: {
        display: false, // ẩn trục X
        grid: { display: false },
      },
      y: {
        display: false, // ẩn trục Y
        grid: { display: false },
      },
    },
  }), []);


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
    <div className="w-full gap-4 space-y-3">
      <div className=" flex flex-col gap-6 rounded-3xl border border-blue-100/60 bg-blue-100 p-6 shadow-sm">
        <div className="flex-1 ">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-500">
                Chi phí tổng
              </p>
              <p className="text-[2rem] font-bold text-slate-800">
                Chi phí hôm nay
              </p>
            </div>
            {/* <p className="text-xl font-bold text-slate-700">
              {formatViCurrency(data.today)}
            </p> */}
            <div className="mt-4 w-[300px] h-[40px]">
              <Line data={mockDailySpendData} options={mockTrendOptions} />
            </div>
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-4 gap-3">
          <StatCard1
            title="Chi phí hôm nay"
            value={formatViCurrency(data.today)}
            icon={LuDollarSign}
            trend={todayTrend}
            color="blue"
          />
          <StatCard1
            title="Chi phí hôm qua"
            value={formatViCurrency(data.yesterday)}
            icon={LuCalendar}
            trend={yesterdayTrend}
            color="indigo"
          />
          <StatCard1
            title="Chi phí tuần này"
            value={formatViCurrency(data.lastWeek)}
            icon={LuTrendingUp}
            color="green"
          />
          <StatCard1
            title="Chi phí tháng này"
            value={formatViCurrency(data.lastWeek)}
            icon={LuTrendingUp}
            color="orange"
          />
        </div>
      </div>
      <div className="min-w-0 flex flex-col p-4 bg-white rounded-lg border border-line">
        <AdSpendData />
      </div>
    </div>
  )
}
