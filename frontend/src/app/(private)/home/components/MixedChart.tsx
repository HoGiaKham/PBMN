"use client"

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js"
import { Chart } from "react-chartjs-2"

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
)

export default function MixedChart() {
  const data = {
    labels: ["Thg 1", "Thg 2", "Thg 3", "Thg 4", "Thg 5", "Thg 6"],
    datasets: [
      {
        type: "bar" as const,
        label: "Đơn hàng",
        data: [120, 150, 180, 160, 200, 220],
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx
          const gradient = ctx.createLinearGradient(0, 0, 0, 350)
          gradient.addColorStop(0, "rgba(59, 130, 246, 0.8)")
          gradient.addColorStop(1, "rgba(59, 130, 246, 0.5)")
          return gradient
        },
        borderRadius: 6,
        order: 2,
      },
      {
        type: "line" as const,
        label: "Tỷ lệ chuyển đổi (%)",
        data: [2.5, 3.0, 3.2, 2.8, 3.5, 3.8],
        borderColor: "rgb(239, 68, 68)",
        backgroundColor: "rgba(239, 68, 68, 0.1)",
        borderWidth: 3,
        pointBackgroundColor: "rgb(239, 68, 68)",
        pointBorderColor: "#fff",
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
        tension: 0.4,
        yAxisID: "y1",
        order: 1,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
        labels: {
          font: {
            size: 12,
            weight: "bold" as const,
          },
          padding: 15,
          usePointStyle: true,
        },
      },
      title: {
        display: true,
        text: "Đơn Hàng & Tỷ Lệ Chuyển Đổi",
        font: {
          size: 18,
          weight: "bold" as const,
        },
        padding: { bottom: 20 },
        color: "#1f2937",
      },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        padding: 12,
        cornerRadius: 8,
        titleFont: { size: 14, weight: "bold" as const },
        bodyFont: { size: 13 },
      },
    },
    scales: {
      y: {
        type: "linear" as const,
        display: true,
        position: "left" as const,
        beginAtZero: true,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
        ticks: {
          font: { size: 11 },
          color: "#6b7280",
        },
      },
      y1: {
        type: "linear" as const,
        display: true,
        position: "right" as const,
        beginAtZero: true,
        grid: {
          drawOnChartArea: false,
        },
        ticks: {
          font: { size: 11 },
          color: "#6b7280",
          callback: function (value: any) {
            return value + "%"
          },
        },
      },
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: { size: 11 },
          color: "#6b7280",
        },
      },
    },
  }

  return (
    <div className="bg-gradient-to-br from-white to-rose-50/30 rounded-lg border border-rose-100 shadow-sm hover:shadow-md transition-shadow p-6 h-[400px]">
      <Chart type="bar" data={data} options={options} />
    </div>
  )
}
