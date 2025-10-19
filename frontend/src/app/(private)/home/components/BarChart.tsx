"use client"

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js"
import { Bar } from "react-chartjs-2"

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

export default function BarChart() {
  const data = {
    labels: ["T2", "T3", "T4", "T5", "T6", "T7", "CN"],
    datasets: [
      {
        label: "Người dùng mới",
        data: [12, 19, 13, 15, 12, 13, 20],
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx
          const gradient = ctx.createLinearGradient(0, 0, 0, 350)
          gradient.addColorStop(0, "rgba(59, 130, 246, 0.9)")
          gradient.addColorStop(1, "rgba(59, 130, 246, 0.6)")
          return gradient
        },
        borderRadius: 8,
        borderSkipped: false,
      },
      {
        label: "Người dùng hoạt động",
        data: [45, 60, 35, 50, 40, 55, 58],
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx
          const gradient = ctx.createLinearGradient(0, 0, 0, 350)
          gradient.addColorStop(0, "rgba(16, 185, 129, 0.9)")
          gradient.addColorStop(1, "rgba(16, 185, 129, 0.6)")
          return gradient
        },
        borderRadius: 8,
        borderSkipped: false,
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
            weight: 600 as any,
          },
          padding: 15,
          usePointStyle: true,
          pointStyle: "rectRounded",
        },
      },
      title: {
        display: true,
        text: "Người Dùng Theo Ngày",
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
        beginAtZero: true,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
        ticks: {
          font: { size: 11 },
          color: "#6b7280",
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
    <div className="bg-gradient-to-br from-white to-emerald-50/30 rounded-lg border border-emerald-100 shadow-sm hover:shadow-md transition-shadow p-6 h-[400px]">
      <Bar data={data} options={options} />
    </div>
  )
}

