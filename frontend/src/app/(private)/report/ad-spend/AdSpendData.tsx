"use client"

import { useEffect, useMemo, useState } from "react"

import {
  type AdSpendChannelReportResponse,
  type AdSpendReportRequest,
  type AdSpendReportResponse,
  type AdSpendReportUser,
} from "@/features/report/services/report-service"

import TimeFilter from "./TimeFilter"
import UserSpendTable from "./UserSpendTable"
import AccountSpendTable from "./AccountSpendTable"
import { TimePreset } from "@/components/common/chat/conversation-time-filter/types"

type AdSpendDataProps = {
  userReportData?: AdSpendReportResponse | null
  channelReportData?: AdSpendChannelReportResponse | null
  isLoadingUserReport?: boolean
  isLoadingChannelReport?: boolean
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
  channelReportData,
  isLoadingUserReport,
  isLoadingChannelReport,
  onReportParamsChange,
}: AdSpendDataProps = {}) {
  const defaultRange = useMemo(() => getDefaultDateRange(), [])

  const [timePreset, setTimePreset] = useState<TimePreset>("month")
  const [fromDate, setFromDate] = useState<Date | null>(defaultRange.from)
  const [toDate, setToDate] = useState<Date | null>(defaultRange.to)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)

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

  useEffect(() => {
    if (filteredUsers.length === 0) {
      setSelectedUserId(null)
      return
    }

    if (!selectedUserId || !filteredUsers.some((user) => user.userId === selectedUserId)) {
      setSelectedUserId(filteredUsers[0].userId)
    }
  }, [filteredUsers, selectedUserId])

  const selectedUserReport = useMemo(() => {
    if (!selectedUserId) return undefined
    return userSpendSummary.find((user) => user.userId === selectedUserId)
  }, [selectedUserId, userSpendSummary])

  const selectedUserChannels = useMemo(() => {
    if (!selectedUserId) return []
    return (channelReportData?.adChannels ?? []).filter((channel) => channel.userId === selectedUserId)
  }, [channelReportData, selectedUserId])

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

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    setFromDate(from)
    setToDate(to)
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="w-full md:max-w-sm">
          <label htmlFor="user-search" className="text-sm font-medium text-slate-600">
            Tìm kiếm nhân viên
          </label>
          <input
            id="user-search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Nhập tên nhân viên..."
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="flex-shrink-0">
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-800">Chi phí theo user</h2>
            <span className="text-sm text-slate-500">
              {filteredUsers.length > 0
                ? `Hiển thị ${filteredUsers.length} user`
                : "Không tìm thấy user phù hợp"}
            </span>
          </div>
          <div className="overflow-hidden rounded-lg border border-line">
            <UserSpendTable
              isLoading={Boolean(isLoadingUserReport)}
              users={filteredUsers}
              dateColumns={dateColumns}
              todayStr={todayStr}
              onUserClick={setSelectedUserId}
              selectedUserId={selectedUserId}
            />
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-800">Chi phí theo channel</h2>
            <span className="text-sm text-slate-500">
              {selectedUserChannels.length} channel
            </span>
          </div>
          <div className="overflow-hidden rounded-lg border border-line">
            <AccountSpendTable
              isLoading={Boolean(isLoadingChannelReport)}
              channels={selectedUserChannels}
              ownerName={selectedUserReport?.fullName}
              dateColumns={dateColumns}
              todayStr={todayStr}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
