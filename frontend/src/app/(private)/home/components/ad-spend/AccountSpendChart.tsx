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
import { formatCurrency } from "@/lib/server/formatNumber"
import { AccountSpendDetail } from "@/features/report/services/report-service"

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

interface AccountSpendChartProps {
  accounts: AccountSpendDetail[]
  title?: string
}

export default function AccountSpendChart({
  accounts,
  title = "Top 20 Accounts",
}: AccountSpendChartProps) {
  // Sort và lấy top 20
  const topAccounts = [...accounts].sort((a, b) => b.totalSpend - a.totalSpend).slice(0, 20)

  if (topAccounts.length === 0) {
    return (
      <div className="bg-white rounded-lg border border-line p-6 h-[400px] flex items-center justify-center">
        <p className="text-gray-500">Không có dữ liệu để hiển thị</p>
      </div>
    )
  }

  const data = {
    labels: topAccounts.map((acc) => acc.accountName || `Account ${acc.accountId}`),
    datasets: [
      {
        label: "Chi phí",
        data: topAccounts.map((acc) => acc.totalSpend),
        backgroundColor: (context: any) => {
          const ctx = context.chart.ctx
          const gradient = ctx.createLinearGradient(0, 0, 0, 350)
          gradient.addColorStop(0, "rgba(59, 130, 246, 0.9)")
          gradient.addColorStop(1, "rgba(59, 130, 246, 0.6)")
          return gradient
        },
        borderRadius: 6,
        borderSkipped: false,
      },
    ],
  }

  const options = {
    indexAxis: "y" as const, // Horizontal bar chart
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: title,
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
        callbacks: {
          label: function (context: any) {
            return `${formatCurrency(context.parsed.x)}đ`
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
        ticks: {
          font: { size: 11 },
          color: "#6b7280",
          callback: function (value: any) {
            return formatCurrency(value) + "đ"
          },
        },
      },
      y: {
        grid: {
          display: false,
        },
        ticks: {
          font: { size: 11 },
          color: "#6b7280",
          maxRotation: 0,
          callback: function (value: any, index: number) {
            const label =
              topAccounts[index]?.accountName || `Account ${topAccounts[index]?.accountId}`
            // Truncate label nếu quá dài
            return label.length > 30 ? label.substring(0, 30) + "..." : label
          },
        },
      },
    },
  }

  return (
    <div className="bg-white rounded-lg border border-line p-6 h-[400px] shadow-sm">
      <Bar data={data} options={options} />
    </div>
  )
}
