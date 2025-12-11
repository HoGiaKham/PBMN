"use client"

import Button from "@/components/common/button/Button"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import {
  getAdSpendReportByChannel,
  updateAdSpendReport,
} from "@/features/report/services/report-service"
import type {
  AdSpendReportRequest,
  AdSpendReportResponse,
  AdSpendReportUser,
} from "@/features/report/types/AdSpend.type"
import { useCallback, useEffect, useMemo, useState } from "react"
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
  const [searchAccountTerm, setSearchAccountTerm] = useState("")
  const [isUpdatingReport, setIsUpdatingReport] = useState(false)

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
    return userSpendSummary.filter((user) =>
      (user.fullName || "").toLowerCase().includes(normalized),
    )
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

  const fetchUserChannels = useCallback(
    async (userId: number) => {
      if (!reportPayload) {
        return []
      }

      const response = await getAdSpendReportByChannel({
        ...reportPayload,
        userIds: [userId],
      })

      return response.adChannels.filter((channel) => channel.userId === userId)
    },
    [reportPayload],
  )

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    setFromDate(from)
    setToDate(to)
  }

  const handleUpdateReport = async () => {
    if (isUpdatingReport) {
      return
    }

    setIsUpdatingReport(true)

    try {
      const result = await updateAdSpendReport()

      if (result.success) {
        showToast({
          status: "success",
          title: "Yêu cầu cập nhật dữ liệu",
          content: "Yêu cầu đã được gửi thành công. Dữ liệu sẽ được cập nhật lại",
        })
      } else {
        showToast({
          status: "failed",
          title: "Cập nhật dữ liệu thất bại",
          content: "Vui lòng thử lại sau.",
        })
      }
    } catch {
      showToast({
        status: "failed",
        title: "Cập nhật dữ liệu thất bại",
        content: "Vui lòng thử lại sau.",
      })
    } finally {
      setIsUpdatingReport(false)
    }
  }

  return (
    <div className="mt-6 flex h-full min-w-0 flex-col p-4 bg-white border border-line rounded-md">
      <div className="mb-3 flex flex-col gap-3 md:flex-row items-end md:justify-between">
        <div className="flex-1 flex items-center gap-3">
          <SearchInput
            onChange={(value) => setSearchTerm(value)}
            placeholder="Nhập tên nhân viên..."
            className="w-[400px]"
          />
          <SearchInput
            onChange={(value) => setSearchAccountTerm(value)}
            placeholder="Nhập tên hoặc id tài khoản..."
            className="w-[400px]"
          />
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>
        <Button
          type="button"
          className="w-full md:w-auto"
          onClick={handleUpdateReport}
          disabled={isUpdatingReport}
        >
          {isUpdatingReport ? "Đang cập nhật..." : "Cập nhật dữ liệu"}
        </Button>
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <div className="overflow-hidden rounded-lg border border-line">
            <UserSpendTable
              isLoading={Boolean(isLoadingUserReport)}
              users={filteredUsers}
              dateColumns={dateColumns}
              todayStr={todayStr}
              searchAccountTerm={searchAccountTerm}
              fetchUserChannels={fetchUserChannels}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
