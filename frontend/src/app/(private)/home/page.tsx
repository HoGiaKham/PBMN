"use client"

import {
  LuActivity,
  LuDollarSign,
  LuEye,
  LuShoppingCart,
  LuTrendingUp,
  LuUsers,
} from "react-icons/lu"
import AdSpend from "./components/ad-spend/AdSpend"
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
    <div className="p-content space-y-3 bg-slate-50">
      <AdSpend />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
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

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <LineChart />
        <BarChart />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <AreaChart />
        <MixedChart />
      </div>

      {/* Charts Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <PieChart />
        <DoughnutChart />
        <RadarChart />
      </div>

      {/* Charts Row 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <PolarAreaChart />
        <div className="bg-gradient-to-br from-white to-slate-50/30 rounded-lg border border-slate-100 shadow-sm p-6 h-[400px] flex items-center justify-center">
          <div className="text-center">
            <h3 className="text-xl font-bold text-gray-700 mb-2">Thêm Charts Tùy Chỉnh</h3>
            <p className="text-gray-500">Bạn có thể thêm nhiều loại biểu đồ khác ở đây</p>
          </div>
        </div>
      </div>
    </div>
  )
}
