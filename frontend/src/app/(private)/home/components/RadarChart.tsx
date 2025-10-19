"use client"

import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from "chart.js"
import { Radar } from "react-chartjs-2"

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

export default function RadarChart() {
  const data = {
    labels: ["UX/UI", "Performance", "SEO", "Accessibility", "Best Practices", "Security"],
    datasets: [
      {
        label: "Tháng này",
        data: [85, 92, 78, 88, 90, 82],
        backgroundColor: "rgba(34, 197, 94, 0.2)",
        borderColor: "rgb(34, 197, 94)",
        borderWidth: 2,
        pointBackgroundColor: "rgb(34, 197, 94)",
        pointBorderColor: "#fff",
        pointHoverBackgroundColor: "#fff",
        pointHoverBorderColor: "rgb(34, 197, 94)",
      },
      {
        label: "Tháng trước",
        data: [75, 85, 72, 82, 80, 75],
        backgroundColor: "rgba(148, 163, 184, 0.2)",
        borderColor: "rgb(148, 163, 184)",
        borderWidth: 2,
        pointBackgroundColor: "rgb(148, 163, 184)",
        pointBorderColor: "#fff",
        pointHoverBackgroundColor: "#fff",
        pointHoverBorderColor: "rgb(148, 163, 184)",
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
        text: "Đánh Giá Hiệu Suất Website",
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
      },
    },
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        ticks: {
          stepSize: 20,
          font: { size: 10 },
          color: "#6b7280",
        },
        grid: {
          color: "rgba(0, 0, 0, 0.08)",
        },
        pointLabels: {
          font: { size: 11, weight: "bold" as const },
          color: "#374151",
        },
      },
    },
  }

  return (
    <div className="bg-gradient-to-br from-white to-green-50/30 rounded-lg border border-green-100 shadow-sm hover:shadow-md transition-shadow p-6 h-[400px]">
      <Radar data={data} options={options} />
    </div>
  )
}

