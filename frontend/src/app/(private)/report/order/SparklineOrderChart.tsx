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
import { formatViCurrency } from "@/lib/server"

ChartJS.register(LineElement, LinearScale, PointElement, CategoryScale, Filler)

interface SparklineOrderChartProps {
  labels: string[]
  orderValues: number[]
  amountValues: number[]
  title?: string
}

export function SparklineOrderChart({
  labels,
  orderValues,
  amountValues,
}: SparklineOrderChartProps) {
  const chartData = useMemo(() => {
    const resolvedLabels = labels.length > 0 ? labels : [""]
    const resolvedOrderValues = orderValues.length > 0 ? orderValues : [0]
    const resolvedAmountValues = amountValues.length > 0 ? amountValues : [0]

    return {
      labels: resolvedLabels,
      datasets: [
        {
          label: "Số đơn hàng",
          data: resolvedOrderValues,
          fill: true,
          borderColor: "#2563eb",
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.15,
          yAxisID: "y",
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
        {
          label: "Tổng giá trị",
          data: resolvedAmountValues,
          fill: false,
          borderColor: "#10b981",
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.15,
          yAxisID: "y1",
          borderDash: [5, 5],
        },
      ],
    }
  }, [labels, orderValues, amountValues])

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      elements: {
        line: { tension: 0.35, borderWidth: 2.5 },
        point: { radius: 0 },
      },
      interaction: {
        mode: "index" as const,
        intersect: false,
      },
      plugins: {
        legend: {
          display: true,
          position: "top" as const,
          labels: {
            usePointStyle: true,
            padding: 10,
            font: {
              size: 11,
            },
          },
        },
        tooltip: {
          enabled: true,
          mode: "index" as const,
          intersect: false,
          callbacks: {
            label: (tooltipItem: TooltipItem<"line">) => {
              const datasetLabel = tooltipItem.dataset.label || ""
              const value = tooltipItem.parsed.y ?? 0

              if (datasetLabel === "Số đơn hàng") {
                return `${datasetLabel}: ${value.toLocaleString(LOCALE)} đơn`
              } else if (datasetLabel === "Tổng giá trị") {
                return `${datasetLabel}: ${formatViCurrency(value)}`
              }
              return `${datasetLabel}: ${value.toLocaleString(LOCALE)}`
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
        y: {
          type: "linear" as const,
          display: true,
          position: "left" as const,
          ticks: {
            color: "#2563eb",
            font: { size: 10 },
          },
          grid: { color: "rgba(148, 163, 184, 0.15)" },
          title: {
            display: true,
            text: "Số đơn hàng",
            color: "#2563eb",
            font: { size: 10 },
          },
        },
        y1: {
          type: "linear" as const,
          display: true,
          position: "right" as const,
          ticks: {
            color: "#10b981",
            font: { size: 10 },
            callback: function (value: any) {
              return formatViCurrency(value)
            },
          },
          grid: { display: false },
          title: {
            display: true,
            text: "Tổng giá trị",
            color: "#10b981",
            font: { size: 10 },
          },
        },
      },
    }),
    [],
  )

  return <Line data={chartData} options={chartOptions} />
}
