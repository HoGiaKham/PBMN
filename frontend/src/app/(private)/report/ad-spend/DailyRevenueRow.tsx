"use client"

import { formatCurrency, formatNumberSimple } from "@/lib/server"
import clsx from "clsx"
import { memo, useMemo } from "react"
import type { DailyRevenueData } from "./DailyRevenueTable"

interface DailyRevenueRowProps {
  row: DailyRevenueData
  index: number
  isToday?: boolean
  isTotal?: boolean
  className?: string
  cellClassName?: string
}

const formatDate = (date: Date | string): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date
  const day = String(dateObj.getDate()).padStart(2, "0")
  const month = String(dateObj.getMonth() + 1).padStart(2, "0")
  const year = dateObj.getFullYear()
  return `${day}-${month}-${year}`
}

const getDayOfWeek = (date: Date | string): string => {
  const dateObj = typeof date === "string" ? new Date(date) : date
  const days = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"]
  return days[dateObj.getDay()]
}

const formatPercentage = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) return "--"
  return `${value.toFixed(2)}%`
}

function DailyRevenueRow({ 
  row, 
  index, 
  isToday = false, 
  isTotal = false,
  className,
  cellClassName,
}: DailyRevenueRowProps) {
  // Tính toán tất cả các giá trị với useMemo
  const calculations = useMemo(() => {
    // CPMess = TỔNG CHI PHÍ / SỐ MESS
    const cpmess = row.messaging > 0 ? row.spend / row.messaging : null
    // Số lead => Tác nghiệp mới
    const totalLead = row.newContactCount ?? 0
    // Số Order => Tác nghiệp chốt đơn
    const totalOrder = row.newOrderCount ?? 0
    // Tỉ lệ xin số = SỐ LEAD / SỐ MESS
    const requestRate = totalLead > 0 && row.messaging > 0 ? (totalLead / row.messaging) * 100 : null
    // CPL = TỔNG CHI PHÍ / SỐ LEAD
    const cpl = totalLead > 0 ? row.spend / totalLead : null
    // TỈ LỆ CHỐT = SỐ ORDER MỚI / SỐ LEAD MỚI
    const closingRate = totalLead > 0 && totalOrder > 0 ? (totalOrder / totalLead) * 100 : null
    const aov = totalOrder > 0 && row.newRevenue !== undefined ? row.newRevenue / totalOrder : null
    const cpo = totalOrder > 0 ? row.spend / totalOrder : null
    const totalRevenue =
      row.newRevenue !== undefined && row.oldRevenue !== undefined
        ? row.newRevenue + row.oldRevenue
        : null
    const cirNew =
      row.newRevenue !== undefined && row.newRevenue > 0 ? (row.spend / row.newRevenue) * 100 : null
    const cirTotal = totalRevenue !== null && totalRevenue > 0 ? (row.spend / totalRevenue) * 100 : null

    return {
      cpmess,
      totalLead,
      totalOrder,
      requestRate,
      cpl,
      closingRate,
      aov,
      cpo,
      totalRevenue,
      cirNew,
      cirTotal,
    }
  }, [
    row.spend,
    row.messaging,
    row.newContactCount,
    row.newOrderCount,
    row.newRevenue,
    row.oldRevenue,
  ])

  const rowDate = typeof row.date === "string" ? new Date(row.date) : row.date

  const defaultRowClassName = clsx(
    "transition-colors hover:bg-gray-50",
    index % 2 === 0 ? "bg-white" : "bg-slate-50",
    isTotal && "bg-gray-100 font-semibold",
  )

  const defaultCellClassName = (isEven: boolean) => clsx(
    isEven ? "bg-white" : "bg-slate-50",
    isToday && "bg-blue-50",
    isTotal && "bg-gray-100",
  )

  return (
    <tr className={className || defaultRowClassName}>
      <td
        className={clsx(
          "px-1.5 py-1.5 border-r border-line min-w-[100px] font-medium text-slate-700 text-[0.775rem]",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
        style={{ position: "sticky", left: 0, zIndex: 2 }}
      >
        {isTotal ? "TỔNG" : formatDate(rowDate)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 border-r border-line min-w-[90px] font-medium text-slate-700 text-slate-600 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
        style={{ position: "sticky", left: 100, zIndex: 2 }}
      >
        {isTotal ? "" : getDayOfWeek(rowDate)}
      </td>

      {/* Marketing Section */}
      {/* TỔNG CHI PHÍ */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l-0 border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(row.spend)}
      </td>
      {/* SỐ MESS */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatNumberSimple(row.messaging)}
      </td>
      {/* CPMess */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(calculations.cpmess)}
      </td>
      {/* CHECKOUT */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatNumberSimple(row.initiateCheckout)}
      </td>
      {/* PURCHASE */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatNumberSimple(row.purchase)}
      </td>
      {/* TỈ LỆ XIN SỐ */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[110px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatPercentage(calculations.requestRate)}
      </td>
      {/* SALE Section */}
      {/* SỐ LEAD */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l-2 border-gray-300 min-w-[90px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatNumberSimple(calculations.totalLead)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[90px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(calculations.cpl)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatPercentage(calculations.closingRate)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatNumberSimple(calculations.totalOrder)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(calculations.aov)}
      </td>

      {/* HIỆU QUẢ Section */}
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l-2 border-gray-300 min-w-[90px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(calculations.cpo)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(row.newRevenue)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[120px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(row.oldRevenue)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[130px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatCurrency(calculations.totalRevenue)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatPercentage(calculations.cirNew)}
      </td>
      <td
        className={clsx(
          "px-1.5 py-1.5 text-right border-l border-line min-w-[100px] font-medium text-[0.775rem] transition-colors text-slate-600",
          cellClassName || defaultCellClassName(index % 2 === 0),
        )}
      >
        {formatPercentage(calculations.cirTotal)}
      </td>
    </tr>
  )
}

export default memo(DailyRevenueRow)
