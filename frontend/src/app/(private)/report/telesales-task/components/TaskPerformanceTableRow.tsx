"use client"

import { memo, useMemo } from "react"
import { formatViCurrency } from "@/lib/server"
import type { TaskPerformanceUser } from "@/features/report/types/TaskPerformance.type"
import { UserGroupType } from "@/features/user-group/types"

/**
 * Component hiển thị phần trăm với màu sắc dựa trên giá trị (progress bar style)
 */
interface PercentDisplayProps {
  value: number
  decimals?: number
}

export function PercentDisplay({ value, decimals = 2 }: PercentDisplayProps) {
  const getProgressColor = (percent: number) => {
    if (percent >= 70) {
      return "bg-green-700"
    } else if (percent >= 50) {
      return "bg-blue-700"
    } else if (percent >= 30) {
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
 * Component hiển thị một row trong bảng báo cáo hiệu suất task
 */
interface TaskPerformanceTableRowProps {
  user: TaskPerformanceUser
  index: number
}

function TaskPerformanceTableRowComponent({ user, index }: TaskPerformanceTableRowProps) {
  // Sử dụng useMemo để tính toán hasSale, hasCustomerService và customerServiceRate
  const { hasSale, hasCustomerService, hasDigitalMarketing, customerServiceRate } = useMemo(() => {
    const groupTypes = user.groupType ? user.groupType.split(',').map(g => g.trim()) : []
    const hasSale = groupTypes.some(g => g.toLowerCase() === UserGroupType.SALE)
    const hasCustomerService = groupTypes.some(g => g.toLowerCase() === UserGroupType.CUSTOMER_SERVICE)
    const hasDigitalMarketing = groupTypes.some(g => g.toLowerCase() === UserGroupType.DIGITAL_MARKETING)

    // Tính toán customerServiceRate: (totalOrder / oldContact) * 100
    // Nếu oldContact là 0 thì thay thế bằng 1 để tránh chia cho 0
    const totalOrder = user.newOrder + user.oldOrder
    const oldContactForCalc = user.oldContact > 0 ? user.oldContact : 1
    const customerServiceRate = (totalOrder / oldContactForCalc) * 100

    return { hasSale, hasCustomerService, hasDigitalMarketing, customerServiceRate }
  }, [user.groupType, user.newOrder, user.oldOrder, user.oldContact])

  return (
    <tr className="hover:bg-gray-50">
      <td className="border-r border-b border-line px-1.5 py-1 text-center">{index + 1}</td>
      <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1">
        {user.fullName || 'Chưa có nhân viên'}
      </td>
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
      <td className="border-r border-b border-line px-1.5 py-1 text-right">
        {formatViCurrency(user.totalRevenue)}
      </td>
      <td className="border-r border-b border-line px-1.5 py-1 text-center space-y-1">
        {(hasSale || hasDigitalMarketing) && <PercentDisplay value={user.newClosingRate} />}
        {hasCustomerService && <PercentDisplay value={customerServiceRate} />}
        {!hasSale && !hasCustomerService && !hasDigitalMarketing && '---'}
      </td>
      <td className="border-r-2 border-b border-b-line border-r-gray-200 px-1.5 py-1 text-right">
        {(user.newOrder + user.oldOrder) > 0 ? formatViCurrency(user.totalRevenue / (user.newOrder + user.oldOrder)) : formatViCurrency(0)}
      </td>
      {/* Giao hàng */}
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
  )
}

// Memoize component để tránh re-render không cần thiết
export const TaskPerformanceTableRow = memo(TaskPerformanceTableRowComponent)
