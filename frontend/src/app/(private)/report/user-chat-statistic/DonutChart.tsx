"use client"

import { Doughnut } from "react-chartjs-2"
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js"
import { useMemo } from "react"
import { UserChatStatisticGroup } from "@/features/report/types/UserChatStatistic.type"

ChartJS.register(ArcElement, Tooltip, Legend)

interface DonutChartProps {
  group: UserChatStatisticGroup
}

const COLORS = [
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#f59e0b", // amber
  "#10b981", // emerald
  "#ef4444", // red
  "#06b6d4", // cyan
  "#84cc16", // lime
  "#f97316", // orange
  "#6366f1", // indigo
]

export default function DonutChart({ group }: DonutChartProps) {
  const chartData = useMemo(() => {
    if (!group.users || group.users.length === 0) {
      return {
        labels: ["Không có dữ liệu"],
        datasets: [
          {
            data: [1],
            backgroundColor: ["#e5e7eb"],
            borderWidth: 0,
          },
        ],
      }
    }

    const labels = group.users.map((u) => u.fullName || `User ${u.userId}`)
    const data = group.users.map((u) => u.messageCount)
    const backgroundColors = group.users.map(
      (_, index) => COLORS[index % COLORS.length],
    )

    return {
      labels,
      datasets: [
        {
          data,
          backgroundColor: backgroundColors,
          borderWidth: 2,
          borderColor: "#ffffff",
        },
      ],
    }
  }, [group])

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "right" as const,
          labels: {
            boxWidth: 12,
            padding: 10,
            font: {
              size: 11,
            },
            generateLabels: (chart: any) => {
              const data = chart.data
              if (data.labels.length === 0) return []
              return data.labels.map((label: string, index: number) => {
                const value = data.datasets[0].data[index]
                const percentage =
                  group.totalMessages > 0
                    ? ((value / group.totalMessages) * 100).toFixed(1)
                    : "0"
                return {
                  text: `${label} (${percentage}%)`,
                  fillStyle: data.datasets[0].backgroundColor[index],
                  strokeStyle: data.datasets[0].borderColor,
                  lineWidth: data.datasets[0].borderWidth,
                  hidden: false,
                  index,
                }
              })
            },
          },
        },
        tooltip: {
          callbacks: {
            label: (context: any) => {
              const label = context.label || ""
              const value = context.parsed || 0
              const percentage =
                group.totalMessages > 0
                  ? ((value / group.totalMessages) * 100).toFixed(2)
                  : "0"
              return `${label}: ${value.toLocaleString("vi-VN")} tin nhắn (${percentage}%)`
            },
          },
        },
      },
    }),
    [group.totalMessages],
  )

  return (
    <div className="h-[300px] w-full">
      <Doughnut data={chartData} options={chartOptions} />
    </div>
  )
}

