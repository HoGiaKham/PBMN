"use client"

import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js"
import { Pie } from "react-chartjs-2"

ChartJS.register(ArcElement, Tooltip, Legend)

export default function PieChart() {
  const data = {
    labels: ["Facebook", "Google", "Instagram", "Twitter", "LinkedIn"],
    datasets: [
      {
        label: "Tài khoản",
        data: [300, 150, 200, 100, 80],
        backgroundColor: [
          "rgba(59, 130, 246, 0.8)",
          "rgba(239, 68, 68, 0.8)",
          "rgba(236, 72, 153, 0.8)",
          "rgba(14, 165, 233, 0.8)",
          "rgba(99, 102, 241, 0.8)",
        ],
        borderColor: [
          "rgb(59, 130, 246)",
          "rgb(239, 68, 68)",
          "rgb(236, 72, 153)",
          "rgb(14, 165, 233)",
          "rgb(99, 102, 241)",
        ],
        borderWidth: 2,
        hoverOffset: 8,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "right" as const,
        labels: {
          font: {
            size: 12,
            weight: "bold" as const,
          },
          padding: 12,
          usePointStyle: true,
          pointStyle: "circle",
        },
      },
      title: {
        display: true,
        text: "Tài Khoản Theo Nền Tảng",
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
  }

  return (
    <div className="bg-gradient-to-br from-white to-sky-50/30 rounded-lg border border-sky-100 shadow-sm hover:shadow-md transition-shadow p-6 h-[400px]">
      <Pie data={data} options={options} />
    </div>
  )
}

