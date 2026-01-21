"use client"

import { formatViCurrency } from "@/lib/server"
import type { TaskPerformanceUser } from "@/features/report/types/TaskPerformance.type"
import { PercentDisplay, TaskPerformanceTableRow } from "./TaskPerformanceTableRow"

interface TaskPerformanceTableProps {
  data: TaskPerformanceUser[]
  totalData: TaskPerformanceUser | null
  isLoading?: boolean
}

/**
 * Component hiển thị bảng báo cáo hiệu suất task
 */
export function TaskPerformanceTable({ data, totalData, isLoading = false }: TaskPerformanceTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-gray-500">Đang tải dữ liệu...</p>
      </div>
    )
  }

  if (!totalData && data.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-gray-500">Không có dữ liệu</p>
      </div>
    )
  }

  // Sử dụng totalData từ props, fallback về giá trị mặc định nếu null
  const total = totalData || {
    assignedUserId: "TOTAL",
    fullName: "TỔNG",
    newContact: 0,
    newOrder: 0,
    newClosingRate: 0,
    oldContact: 0,
    oldOrder: 0,
    oldClosingRate: 0,
    totalRevenue: 0,
    newRevenue: 0,
    oldRevenue: 0,
    totalProductQuantity: 0,
    newProductQuantity: 0,
    oldProductQuantity: 0,
  }
  // Danh sách users thực tế
  const userList = data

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
            <th colSpan={3} className="bg-blue-800 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">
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
            <th className="bg-blue-700 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Doanh thu</th>
            <th className="bg-blue-700 border-r border-b border-line px-1.5 py-1 !font-medium text-center">Tỉ lệ chốt</th>
            <th className="bg-blue-700 border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 !font-medium text-center">Trung bình đơn</th>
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
            <td className="border-r border-b border-line px-1.5 py-1 text-right">
              {formatViCurrency(total.totalRevenue)}
            </td>
            <td className="border-r border-b border-line px-1.5 py-1 text-right"></td>
            <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
              {(total.newOrder + total.oldOrder) > 0 ? formatViCurrency(total.totalRevenue / (total.newOrder + total.oldOrder)) : formatViCurrency(0)}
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
            <TaskPerformanceTableRow key={user.assignedUserId} user={user} index={index} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
