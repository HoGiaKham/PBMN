"use client"

import { OrderStatus } from "./order.enums"
import { FaBoxOpen, FaCheckCircle, FaClock, FaTimesCircle } from "react-icons/fa"
import { LuTrendingUp } from "react-icons/lu"

export const ORDER_STATUS_CONFIG = {
  [OrderStatus.NEW]: {
    label: "Mới",
    color: "bg-blue-50 text-blue-600",
    badgeColor: "bg-blue-100 text-blue-700",
    headerColor: "bg-blue-600",
    borderColor: "border-blue-600",
    icon: <LuTrendingUp className="w-3.5 h-3.5" />,
  },
  [OrderStatus.PENDING_SHIPMENT]: {
    label: "Đã tạo vận đơn",
    color: "bg-amber-50 text-amber-600",
    badgeColor: "bg-amber-100 text-amber-700",
    headerColor: "bg-amber-600",
    borderColor: "border-amber-600",
    icon: <FaClock className="w-3.5 h-3.5" />,
  },
  [OrderStatus.CONFIRMED]: {
    label: "Đã xác nhận",
    color: "bg-cyan-50 text-cyan-600",
    badgeColor: "bg-cyan-100 text-cyan-700",
    headerColor: "bg-cyan-600",
    borderColor: "border-cyan-600",
    icon: <FaCheckCircle className="w-3.5 h-3.5" />,
  },
  [OrderStatus.DELIVERED]: {
    label: "Đã giao",
    color: "bg-green-50 text-green-600",
    badgeColor: "bg-green-100 text-green-700",
    headerColor: "bg-green-600",
    borderColor: "border-green-600",
    icon: <FaBoxOpen className="w-3.5 h-3.5" />,
  },
  [OrderStatus.FAILED_DELIVERY]: {
    label: "Giao thất bại",
    color: "bg-red-50 text-red-600",
    badgeColor: "bg-red-100 text-red-700",
    headerColor: "bg-red-600",
    borderColor: "border-red-600",
    icon: <FaTimesCircle className="w-3.5 h-3.5" />,
  },
  [OrderStatus.RETURNED]: {
    label: "Đã hoàn",
    color: "bg-purple-50 text-purple-600",
    badgeColor: "bg-purple-100 text-purple-700",
    headerColor: "bg-purple-600",
    borderColor: "border-purple-600",
    icon: <FaBoxOpen className="w-3.5 h-3.5" />,
  },
  [OrderStatus.COMPLETED]: {
    label: "Hoàn tất",
    color: "bg-emerald-50 text-emerald-600",
    badgeColor: "bg-emerald-100 text-emerald-700",
    headerColor: "bg-emerald-600",
    borderColor: "border-emerald-600",
    icon: <FaCheckCircle className="w-3.5 h-3.5 text-emerald-700" />,
  },
  [OrderStatus.CANCELLED]: {
    label: "Đã hủy",
    color: "bg-red-50 text-red-600",
    badgeColor: "bg-red-100 text-red-700",
    headerColor: "bg-red-600",
    borderColor: "border-red-600",
    icon: <FaTimesCircle className="w-3.5 h-3.5" />,
  },
} as const

/**
 * Helper function to get order status label
 */
export function getOrderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_CONFIG[status]?.label || status
}
