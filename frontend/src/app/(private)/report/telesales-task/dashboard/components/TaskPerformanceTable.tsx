"use client"

import { formatViCurrency } from "@/lib/server"
import type { TaskPerformanceUser } from "@/features/report/types/TaskPerformance.type"

interface TaskPerformanceTableProps {
  users: TaskPerformanceUser[]
  isLoading?: boolean
}

/**
 * Component hiển thị bảng báo cáo hiệu suất task
 */
export function TaskPerformanceTable({
  users,
  isLoading = false,
}: TaskPerformanceTableProps) {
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

  // Tính tổng
  const total = users.reduce(
    (acc, user) => {
      acc.newCustomer.contact += user.newCustomer.contact
      acc.newCustomer.closedOrders += user.newCustomer.closedOrders
      acc.newCustomer.productCount += user.newCustomer.productCount
      acc.newCustomer.revenue += user.newCustomer.revenue
      acc.oldCustomer.contact += user.oldCustomer.contact
      acc.oldCustomer.closedOrders += user.oldCustomer.closedOrders
      acc.oldCustomer.revenue += user.oldCustomer.revenue
      acc.totalRevenue.revenue += user.totalRevenue.revenue
      return acc
    },
    {
      newCustomer: {
        contact: 0,
        closedOrders: 0,
        productCount: 0,
        revenue: 0,
      },
      oldCustomer: {
        contact: 0,
        closedOrders: 0,
        revenue: 0,
      },
      totalRevenue: {
        revenue: 0,
      },
    },
  )

  // Tính tỉ lệ và giá trị đơn cho tổng
  const totalNewCustomerClosingRate =
    total.newCustomer.contact > 0
      ? (total.newCustomer.closedOrders / total.newCustomer.contact) * 100
      : 0
  const totalNewCustomerAverageOrderValue =
    total.newCustomer.closedOrders > 0
      ? total.newCustomer.revenue / total.newCustomer.closedOrders
      : 0

  const totalOldCustomerClosingRate =
    total.oldCustomer.contact > 0
      ? (total.oldCustomer.closedOrders / total.oldCustomer.contact) * 100
      : 0
  const totalOldCustomerAverageOrderValue =
    total.oldCustomer.closedOrders > 0
      ? total.oldCustomer.revenue / total.oldCustomer.closedOrders
      : 0

  const totalRevenueClosingRate =
    total.newCustomer.contact + total.oldCustomer.contact > 0
      ? ((total.newCustomer.closedOrders + total.oldCustomer.closedOrders) /
          (total.newCustomer.contact + total.oldCustomer.contact)) *
        100
      : 0
  const totalRevenueAverageOrderValue =
    total.newCustomer.closedOrders + total.oldCustomer.closedOrders > 0
      ? total.totalRevenue.revenue /
        (total.newCustomer.closedOrders + total.oldCustomer.closedOrders)
      : 0

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-blue-600 text-white">
            <th className="border border-gray-300 px-3 py-2 text-left font-semibold">
              STT
            </th>
            <th className="border border-gray-300 px-3 py-2 text-left font-semibold">
              Nhân viên
            </th>
            <th
              colSpan={6}
              className="border border-gray-300 px-3 py-2 text-center font-semibold"
            >
              Khách hàng mới
            </th>
            <th
              colSpan={5}
              className="border border-gray-300 px-3 py-2 text-center font-semibold"
            >
              Khách hàng cũ
            </th>
            <th
              colSpan={3}
              className="border border-gray-300 px-3 py-2 text-center font-semibold"
            >
              Doanh số tổng
            </th>
          </tr>
          <tr className="bg-blue-500 text-white">
            <th className="border border-gray-300 px-3 py-2"></th>
            <th className="border border-gray-300 px-3 py-2"></th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Contact
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Đơn chốt
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Tỉ lệ chốt đơn (%)
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Số sản phẩm
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Doanh số
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Giá trị đơn
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Contact
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Đơn chốt
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Doanh số
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Giá trị đơn
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Tỉ lệ chốt đơn
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Tỉ lệ chốt đơn
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Doanh số
            </th>
            <th className="border border-gray-300 px-3 py-2 text-center">
              Giá trị đơn
            </th>
          </tr>
        </thead>
        <tbody>
          {/* Row tổng */}
          <tr className="bg-gray-100 font-semibold">
            <td className="border border-gray-300 px-3 py-2 text-center">
              Tổng
            </td>
            <td className="border border-gray-300 px-3 py-2 font-semibold">
              Tổng
            </td>
            {/* Khách hàng mới */}
            <td className="border border-gray-300 px-3 py-2 text-center">
              {total.newCustomer.contact}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-center">
              {total.newCustomer.closedOrders}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-center">
              {totalNewCustomerClosingRate.toFixed(2)}%
            </td>
            <td className="border border-gray-300 px-3 py-2 text-center">
              {total.newCustomer.productCount}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-right">
              {formatViCurrency(total.newCustomer.revenue)}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-right">
              {formatViCurrency(totalNewCustomerAverageOrderValue)}
            </td>
            {/* Khách hàng cũ */}
            <td className="border border-gray-300 px-3 py-2 text-center">
              {total.oldCustomer.contact}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-center">
              {total.oldCustomer.closedOrders}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-right">
              {formatViCurrency(total.oldCustomer.revenue)}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-right">
              {formatViCurrency(totalOldCustomerAverageOrderValue)}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-center">
              {totalOldCustomerClosingRate.toFixed(2)}%
            </td>
            {/* Doanh số tổng */}
            <td className="border border-gray-300 px-3 py-2 text-center">
              {totalRevenueClosingRate.toFixed(2)}%
            </td>
            <td className="border border-gray-300 px-3 py-2 text-right">
              {formatViCurrency(total.totalRevenue.revenue)}
            </td>
            <td className="border border-gray-300 px-3 py-2 text-right">
              {formatViCurrency(totalRevenueAverageOrderValue)}
            </td>
          </tr>

          {/* Rows từng user */}
          {users.map((user, index) => (
            <tr key={user.userId} className="hover:bg-gray-50">
              <td className="border border-gray-300 px-3 py-2 text-center">
                {index + 1}
              </td>
              <td className="border border-gray-300 px-3 py-2">
                {user.fullName}
              </td>
              {/* Khách hàng mới */}
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.newCustomer.contact}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.newCustomer.closedOrders}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.newCustomer.closingRate.toFixed(2)}%
              </td>
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.newCustomer.productCount}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-right">
                {formatViCurrency(user.newCustomer.revenue)}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-right">
                {formatViCurrency(user.newCustomer.averageOrderValue)}
              </td>
              {/* Khách hàng cũ */}
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.oldCustomer.contact}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.oldCustomer.closedOrders}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-right">
                {formatViCurrency(user.oldCustomer.revenue)}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-right">
                {formatViCurrency(user.oldCustomer.averageOrderValue)}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.oldCustomer.closingRate.toFixed(2)}%
              </td>
              {/* Doanh số tổng */}
              <td className="border border-gray-300 px-3 py-2 text-center">
                {user.totalRevenue.closingRate.toFixed(2)}%
              </td>
              <td className="border border-gray-300 px-3 py-2 text-right">
                {formatViCurrency(user.totalRevenue.revenue)}
              </td>
              <td className="border border-gray-300 px-3 py-2 text-right">
                {formatViCurrency(user.totalRevenue.averageOrderValue)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

