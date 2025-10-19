"use client"

import {
  Chart as ChartJS,
  RadialLinearScale,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js"
import { PolarArea } from "react-chartjs-2"

ChartJS.register(RadialLinearScale, ArcElement, Tooltip, Legend)

export default function PolarAreaChart() {
  const data = {
    labels: ["Quảng cáo", "Social", "Email", "Direct", "Organic"],
    datasets: [
      {
        label: "Nguồn Traffic",
        data: [35, 25, 15, 12, 13],
        backgroundColor: [
          "rgba(59, 130, 246, 0.7)",
          "rgba(16, 185, 129, 0.7)",
          "rgba(251, 146, 60, 0.7)",
          "rgba(168, 85, 247, 0.7)",
          "rgba(236, 72, 153, 0.7)",
        ],
        borderColor: [
          "rgb(59, 130, 246)",
          "rgb(16, 185, 129)",
          "rgb(251, 146, 60)",
          "rgb(168, 85, 247)",
          "rgb(236, 72, 153)",
        ],
        borderWidth: 2,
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
        },
      },
      title: {
        display: true,
        text: "Nguồn Traffic Website",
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
        callbacks: {
          label: function (context: any) {
            return context.label + ": " + context.parsed.r + "%"
          },
        },
      },
    },
    scales: {
      r: {
        beginAtZero: true,
        ticks: {
          display: false,
        },
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
      },
    },
  }

  return (
    <div className="bg-gradient-to-br from-white to-orange-50/30 rounded-lg border border-orange-100 shadow-sm hover:shadow-md transition-shadow p-6 h-[400px]">
      <PolarArea data={data} options={options} />
    </div>
  )
}

