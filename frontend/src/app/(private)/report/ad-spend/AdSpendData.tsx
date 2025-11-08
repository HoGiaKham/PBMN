"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import {
  getAdSpendReportByChannel,
  type AdSpendReportRequest,
  type AdSpendReportResponse,
  type AdSpendReportUser,
} from "@/features/report/services/report-service"

import { TimePreset } from "@/components/common/chat/conversation-time-filter/types"
import SearchInput from "@/components/common/form/SearchInput"
import TimeFilter from "./TimeFilter"
import UserSpendTable from "./UserSpendTable"

type AdSpendDataProps = {
  userReportData?: AdSpendReportResponse | null
  isLoadingUserReport?: boolean
  onReportParamsChange?: (payload: AdSpendReportRequest) => void
}

function getDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getDefaultDateRange() {
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - 14)

  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  end.setDate(end.getDate() + 3)

  return {
    from: start,
    to: end,
  }
}

export default function AdSpendData({
  userReportData,
  isLoadingUserReport,
  onReportParamsChange,
}: AdSpendDataProps = {}) {
  const defaultRange = useMemo(() => getDefaultDateRange(), [])

  const [timePreset, setTimePreset] = useState<TimePreset>("month")
  const [fromDate, setFromDate] = useState<Date | null>(defaultRange.from)
  const [toDate, setToDate] = useState<Date | null>(defaultRange.to)
  const [searchTerm, setSearchTerm] = useState("")

  const reportPayload = useMemo(() => {
    if (!fromDate || !toDate) {
      return null
    }

    return {
      fromDate,
      toDate,
      withDetail: false,
    }
  }, [fromDate, toDate])

  useEffect(() => {
    if (reportPayload) {
      onReportParamsChange?.(reportPayload)
    }
  }, [reportPayload, onReportParamsChange])

  const userSpendSummary = useMemo<AdSpendReportUser[]>(
    () => userReportData?.users ?? [],
    [userReportData],
  )

  const filteredUsers = useMemo(() => {
    if (!searchTerm.trim()) {
      return userSpendSummary
    }

    const normalized = searchTerm.toLowerCase()
    return userSpendSummary.filter((user) => (user.fullName || "").toLowerCase().includes(normalized))
  }, [searchTerm, userSpendSummary])

  const dateColumns = useMemo(() => {
    if (!fromDate || !toDate) return []
    const dates: Date[] = []
    const cursor = new Date(fromDate)
    cursor.setHours(0, 0, 0, 0)
    const end = new Date(toDate)
    end.setHours(23, 59, 59, 999)

    while (cursor <= end) {
      dates.push(new Date(cursor))
      cursor.setDate(cursor.getDate() + 1)
    }

    return dates
  }, [fromDate, toDate])

  const todayStr = useMemo(() => {
    const now = new Date()
    return getDateKey(now)
  }, [])

  const fetchUserChannels = useCallback(async (userId: number) => {
    if (!reportPayload) {
      return []
    }

    const response = await getAdSpendReportByChannel({
      ...reportPayload,
      userIds: [userId],
    })

    return response.adChannels.filter((channel) => channel.userId === userId)
  }, [reportPayload])

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    setFromDate(from)
    setToDate(to)
  }

  return (
    <div className="mt-6 flex h-full min-w-0 flex-col">
      <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex-1 flex items-center gap-4">
          <SearchInput
            onChange={(value) => setSearchTerm(value)}
            placeholder="Nhập tên nhân viên..."
            className="w-[400px]"
          />
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>
        <div className="flex-shrink-0">
          <p className="text-sm text-slate-500">
            {filteredUsers.length > 0 ? `Hiển thị ${filteredUsers.length} user` : "Không tìm thấy user phù hợp"}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <div className="overflow-hidden rounded-lg border border-line">
            <UserSpendTable
              isLoading={Boolean(isLoadingUserReport)}
              users={filteredUsers}
              dateColumns={dateColumns}
              todayStr={todayStr}
              fetchUserChannels={fetchUserChannels}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
