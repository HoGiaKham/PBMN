"use client"

import {
  LuActivity,
  LuDollarSign,
  LuEye,
  LuShoppingCart,
  LuTrendingUp,
  LuUsers,
} from "react-icons/lu"
import AreaChart from "./components/AreaChart"
import BarChart from "./components/BarChart"
import DoughnutChart from "./components/DoughnutChart"
import LineChart from "./components/LineChart"
import MixedChart from "./components/MixedChart"
import PieChart from "./components/PieChart"
import PolarAreaChart from "./components/PolarAreaChart"
import RadarChart from "./components/RadarChart"
import StatCard from "./components/StatCard"

export default function HomePage() {
  return (
    <div className="bg-slate-50 min-h-screen space-y-4">
      <section className="p-content pt-4 space-y-4">
        <div className="grid gap-3 lg:grid-cols-[2fr,1fr]">
          <div className="rounded-lg border border-slate-100 bg-white shadow-sm p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Tổng quan
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">
                  Hi SocialFlow, đây là snapshot hôm nay
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Theo dõi nhanh doanh thu, đơn hàng và tương tác khách hàng.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button className="px-3 py-2 text-sm font-semibold text-white bg-primary rounded-md shadow-sm hover:bg-primary/90 transition">
                  Tạo báo cáo
                </button>
                <button className="px-3 py-2 text-sm font-semibold text-primary bg-primary-bg rounded-md border border-primary/20 hover:bg-primary-bg/80 transition">
                  Xem chi tiết
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { label: "Đơn hàng mới", value: "+86", tone: "text-emerald-600", badge: "Hôm nay" },
                {
                  label: "Tin nhắn chưa đọc",
                  value: "24",
                  tone: "text-amber-600",
                  badge: "Cần xử lý",
                },
                {
                  label: "Chiến dịch đang chạy",
                  value: "12",
                  tone: "text-sky-700",
                  badge: "Marketing",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-md border border-slate-100 bg-slate-50/60 px-3 py-2 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                    <span>{item.label}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-primary border border-primary/20">
                      {item.badge}
                    </span>
                  </div>
                  <p className={`text-lg font-bold ${item.tone}`}>{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 bg-gradient-to-br from-primary to-primary/90 text-white shadow-sm p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/80">
              Tình trạng máy chủ
            </p>
            <h3 className="text-lg sm:text-xl font-bold mt-2">Live sync dữ liệu OK</h3>
            <p className="text-sm text-white/80 mt-1">Realtime notifications & chat sẵn sàng.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold border border-white/20">
                API 99.9% Uptime
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold border border-white/20">
                Queue: 0 pending
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="p-content space-y-4 pb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          <StatCard
            title="Tổng doanh thu"
            value="₫125M"
            icon={LuDollarSign}
            trend={{ value: 12.5, isPositive: true }}
            color="green"
          />
          <StatCard
            title="Đơn hàng"
            value="1,234"
            icon={LuShoppingCart}
            trend={{ value: 8.3, isPositive: true }}
            color="blue"
          />
          <StatCard
            title="Người dùng"
            value="8,456"
            icon={LuUsers}
            trend={{ value: 3.2, isPositive: false }}
            color="purple"
          />
          <StatCard
            title="Chuyển đổi"
            value="3.24%"
            icon={LuTrendingUp}
            trend={{ value: 1.5, isPositive: true }}
            color="orange"
          />
          <StatCard
            title="Lượt xem"
            value="45.2K"
            icon={LuEye}
            trend={{ value: 7.8, isPositive: true }}
            color="indigo"
          />
          <StatCard
            title="Hoạt động"
            value="892"
            icon={LuActivity}
            trend={{ value: 2.4, isPositive: true }}
            color="red"
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          <LineChart />
          <BarChart />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          <AreaChart />
          <MixedChart />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
          <PieChart />
          <DoughnutChart />
          <RadarChart />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          <PolarAreaChart />
          <div className="bg-gradient-to-br from-white to-slate-50/30 rounded-lg border border-slate-100 shadow-sm p-6 h-[400px] flex items-center justify-center">
            <div className="text-center">
              <h3 className="text-xl font-bold text-gray-700 mb-2">Thêm Charts Tùy Chỉnh</h3>
              <p className="text-gray-500">Bạn có thể thêm nhiều loại biểu đồ khác ở đây</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
