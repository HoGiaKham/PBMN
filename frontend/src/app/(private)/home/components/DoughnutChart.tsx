"use client"

import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js"
import { Doughnut } from "react-chartjs-2"

ChartJS.register(ArcElement, Tooltip, Legend)

export default function DoughnutChart() {
  const data = {
    labels: ["Đang chạy", "Tạm dừng", "Hoàn thành", "Hủy bỏ"],
    datasets: [
      {
        label: "Chiến dịch",
        data: [45, 15, 30, 10],
        backgroundColor: [
          "rgba(16, 185, 129, 0.8)",
          "rgba(251, 146, 60, 0.8)",
          "rgba(59, 130, 246, 0.8)",
          "rgba(239, 68, 68, 0.8)",
        ],
        borderColor: [
          "rgb(16, 185, 129)",
          "rgb(251, 146, 60)",
          "rgb(59, 130, 246)",
          "rgb(239, 68, 68)",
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
        text: "Trạng Thái Chiến Dịch",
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
    <div className="bg-gradient-to-br from-white to-amber-50/30 rounded-lg border border-amber-100 shadow-sm hover:shadow-md transition-shadow p-6 h-[400px]">
      <Doughnut data={data} options={options} />
    </div>
  )
}

