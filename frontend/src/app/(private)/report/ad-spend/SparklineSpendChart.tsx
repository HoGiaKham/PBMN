import { Line } from "react-chartjs-2"
import {
  Chart as ChartJS,
  LineElement,
  LinearScale,
  PointElement,
  CategoryScale,
  Filler,
} from "chart.js"
import type { TooltipItem } from "chart.js"
import { LOCALE } from "@/lib/constants"
import { useMemo } from "react"

ChartJS.register(LineElement, LinearScale, PointElement, CategoryScale, Filler)

interface SparklineSpendChartProps {
  labels: string[]
  values: number[]
  title?: string
}

export function SparklineSpendChart({ labels, values }: SparklineSpendChartProps) {
  const chartData = useMemo(() => {
    const resolvedLabels = labels.length > 0 ? labels : [""]
    const resolvedValues = values.length > 0 ? values : [0]
    return {
      labels: resolvedLabels,
      datasets: [
        {
          label: "Chi phí theo ngày",
          data: resolvedValues,
          fill: true,
          borderColor: "#2563eb",
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.15,
          backgroundColor: (context: any) => {
            const chart = context.chart
            const { ctx, chartArea } = chart
            if (!chartArea) return null

            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
            gradient.addColorStop(0, "rgba(37, 99, 235, 0.4)")
            gradient.addColorStop(0.6, "rgba(37, 99, 235, 0.1)")
            gradient.addColorStop(1, "rgba(37, 99, 235, 0)")
            return gradient
          },
        },
      ],
    }
  }, [labels, values])

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      elements: {
        line: { tension: 0.35, borderWidth: 2.5 },
        point: { radius: 0 },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: true,
          mode: "index" as const,
          intersect: false,
          callbacks: {
            label: (tooltipItem: TooltipItem<"line">) => {
              const value = tooltipItem.parsed.y ?? 0
              return value.toLocaleString(LOCALE)
            },
          },
        },
      },
      scales: {
        x: {
          display: true,
          ticks: {
            display: true,
            color: "#1e293b",
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 10,
          },
          grid: { color: "rgba(148, 163, 184, 0.25)" },
        },
        y: { display: false, grid: { display: false } },
      },
    }),
    [],
  )

  return <Line data={chartData} options={chartOptions} />
}
