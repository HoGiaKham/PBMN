"use client"

import { memo } from "react"
import DailyRevenueRow from "./DailyRevenueRow"
import type { DailyRevenueData } from "./DailyRevenueTable"

interface DailyRevenueTotalRowProps {
  row: DailyRevenueData
}

function DailyRevenueTotalRow({ row }: DailyRevenueTotalRowProps) {
  return (
    <DailyRevenueRow
      row={row}
      index={-1}
      isTotal={true}
      className="bg-gradient-to-r from-blue-100 via-indigo-100 to-blue-100 border-t-2 border-b-2 border-blue-400 font-bold shadow-md hover:shadow-lg transition-shadow"
      cellClassName="bg-gradient-to-r from-blue-100 via-indigo-100 to-blue-100 font-bold text-slate-900"
    />
  )
}

export default memo(DailyRevenueTotalRow)
