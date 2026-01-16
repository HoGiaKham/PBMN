"use client"

import { formatViCurrency } from "@/lib/server"
import type { TaskPerformanceUser } from "@/features/report/types/TaskPerformance.type"

interface TaskPerformanceTableProps {
  users: TaskPerformanceUser[]
  isLoading?: boolean
}

/**
 * Component hiển thị phần trăm với màu sắc dựa trên giá trị (progress bar style)
 */
interface PercentDisplayProps {
  value: number
  decimals?: number
}

function PercentDisplay({ value, decimals = 2 }: PercentDisplayProps) {
  const getProgressColor = (percent: number) => {
    if (percent >= 70) {
      return "bg-green-700"
    } else if (percent >= 40) {
      return "bg-blue-700"
    } else if (percent >= 20) {
      return "bg-yellow-500"
    } else {
      return "bg-red-700"
    }
  }

  const displayValue = value.toFixed(decimals)
  const percentValue = Math.min(Math.max(value, 0), 100) // Clamp between 0 and 100

  return (
    <div className="relative w-full h-6 bg-gray-200 rounded overflow-hidden">
      <div
        className={`absolute top-0 left-0 h-full ${getProgressColor(value)} transition-all duration-300`}
        style={{ width: `${percentValue}%` }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] z-[2]">
        {displayValue}%
      </div>
    </div>
  )
}

/**
 * Component hiển thị bảng báo cáo hiệu suất task
 */
export function TaskPerformanceTable({ users, isLoading = false }: TaskPerformanceTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-gray-500">Đang tải dữ liệu...</p>
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-gray-500">Không có dữ liệu</p>
      </div>
    )
  }

  // Row tổng từ backend là phần tử đầu tiên (sort_key = 0, ORDER BY sort_key ASC)
  const total = users[0]
  // Danh sách users thực tế (bỏ qua row tổng)
  const userList = users.slice(1)

  return (
    <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar border border-line rounded-df">
      <table className="w-full border-separate border-spacing-0 text-[0.75rem]">
        <thead className="sticky top-0 z-10 !font-medium">
          <tr className="bg-blue-700 text-white">
            <th rowSpan={2} className="border-r border-b border-line px-1.5 py-1 !font-medium text-left">STT</th>
            <th rowSpan={2} className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-left w-[100px] max-w-[100px]">Nhân viên</th>
            <th colSpan={6} className="bg-green-700 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">
              Khách hàng mới
            </th>
            <th colSpan={6} className="bg-red-700 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">
              Khách hàng cũ
            </th>
            <th colSpan={2} className="bg-blue-800 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">
              Doanh số
            </th>
            <th colSpan={3} className="bg-purple-700 border-r border-b border-line px-1.5 py-1 !font-medium text-center">
              Giao hàng
            </th>
          </tr>
          <tr className="bg-blue-700 text-white">
            {/* <th className="border-r border-b border-line px-1.5 py-1 !font-medium"></th>
            <th className="border-r border-b border-line px-1.5 py-1 !font-medium"></th> */}
            {/* Khách hàng mới - 6 cột */}
            <th className="bg-green-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Contact</th>
            <th className="bg-green-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Đơn chốt</th>
            <th className="bg-green-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center w-[70px]">Tỉ lệ chốt đơn (%)</th>
            <th className="bg-green-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Số sản phẩm</th>
            <th className="bg-green-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Doanh thu</th>
            <th className="bg-green-600 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">Trung bình đơn</th>
            {/* Khách hàng cũ - 6 cột */}
            <th className="bg-red-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Contact</th>
            <th className="bg-red-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Đơn chốt</th>
            <th className="bg-red-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center w-[70px]">Tỉ lệ chốt đơn (%)</th>
            <th className="bg-red-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Số sản phẩm</th>
            <th className="bg-red-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Doanh thu</th>
            <th className="bg-red-600 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">Trung bình đơn</th>
            {/* Doanh số - 2 cột */}
            <th className="bg-blue-700 border-r border-b border-line px-1.5 py-1 !font-medium text-center w-[70px]">Tỉ lệ chốt đơn (%)</th>
            <th className="bg-blue-700 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">Doanh thu</th>
            {/* Giao hàng - 3 cột */}
            <th className="bg-purple-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center w-[70px]">Tỉ lệ hoàn (%)</th>
            <th className="bg-purple-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Phí COD</th>
            <th className="bg-purple-600 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Đã cọc</th>
          </tr>
        </thead>
        <tbody>
          {/* Row tổng */}
          <tr className="bg-gray-100 font-semibold">
            <td className="border-r border-b border-line px-1.5 py-1 text-center">#</td>
            <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 font-semibold">Tổng</td>
            {/* Khách hàng mới */}
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {total.newContact}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {total.newOrder}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              <PercentDisplay value={total.newClosingRate} />
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {total.newProductQuantity}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-right">
              {formatViCurrency(total.newRevenue)}
            </td>
            <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
              {total.newOrder > 0 ? formatViCurrency(total.newRevenue / total.newOrder) : "-"}
            </td>
            {/* Khách hàng cũ */}
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {total.oldContact}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {total.oldOrder}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              <PercentDisplay value={total.oldClosingRate} />
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {total.oldProductQuantity}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-right">
              {formatViCurrency(total.oldRevenue)}
            </td>
            <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
              {total.oldOrder > 0 ? formatViCurrency(total.oldRevenue / total.oldOrder) : "-"}
            </td>
            {/* Doanh số tổng */}
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              {(total.newContact + total.oldContact) > 0
                ? <PercentDisplay value={((total.newOrder + total.oldOrder) / (total.newContact + total.oldContact)) * 100} />
                : <PercentDisplay value={0} />}
            </td>
            <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
              {formatViCurrency(total.totalRevenue)}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-center">
              <PercentDisplay value={0} />
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-right">
              {formatViCurrency(0)}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-right">
              {formatViCurrency(0)}
            </td>
          </tr>

          {/* Rows từng user */}
          {userList.map((user, index) => (
            <tr key={user.assignedUserId} className="hover:bg-gray-50">
              <td className="border-r border-b border-line px-1.5 py-1 text-center">{index + 1}</td>
              <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1">{user.fullName}</td>
              {/* Khách hàng mới */}
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {user.newContact}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {user.newOrder}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                <PercentDisplay value={user.newClosingRate} />
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {user.newProductQuantity}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-right">
                {formatViCurrency(user.newRevenue)}
              </td>
              <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
                {user.newOrder > 0 ? formatViCurrency(user.newRevenue / user.newOrder) : formatViCurrency(0)}
              </td>
              {/* Khách hàng cũ */}
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {user.oldContact}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {user.oldOrder}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                <PercentDisplay value={user.oldClosingRate} />
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {user.oldProductQuantity}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-right">
                {formatViCurrency(user.oldRevenue)}
              </td>
              <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
                {user.oldOrder > 0 ? formatViCurrency(user.oldRevenue / user.oldOrder) : formatViCurrency(0)}
              </td>
              {/* Doanh số tổng */}
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                {(user.newContact + user.oldContact) > 0
                  ? <PercentDisplay value={((user.newOrder + user.oldOrder) / (user.newContact + user.oldContact)) * 100} />
                  : <PercentDisplay value={0} />}
              </td>
              <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
                {formatViCurrency(user.totalRevenue)}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-center">
                <PercentDisplay value={0} />
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-right">
                {formatViCurrency(0)}
              </td>
              <td className="border-r border-b border-line px-1.5 py-1 text-right">
                {formatViCurrency(0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
