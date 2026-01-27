"use client"

import Button from "@/components/common/button/Button"
import TimeFilter from "@/components/common/TimeFilter"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import {
  getAdSpendReportByChannel,
  getAdSpendReportByUser,
  updateAdSpendReport,
} from "@/features/report/services/report-service"
import type {
  AdSpendReportRequest,
  AdSpendReportResponse,
  AdSpendReportUser,
} from "@/features/report/types/AdSpend.type"
import { queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useMemo, useState } from "react"
import { LuRefreshCw } from "react-icons/lu"
import UserSpendTable from "./UserSpendTable"
import { SparklineSpendChart } from "./SparklineSpendChart"
import { hasPermission } from "@/lib/shared/permissions-storage"
import { PERMISSIONS } from "@/lib/shared/permission.constants"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"

type AdSpendDataProps = {}

function getDateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getDefaultDateRange() {
  const now = new Date()

  // Ngày đầu tháng hiện tại
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  start.setHours(0, 0, 0, 0)

  // Ngày cuối tháng hiện tại
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  end.setHours(23, 59, 59, 999)

  return {
    from: start,
    to: end,
  }
}

export default function AdSpendData({ }: AdSpendDataProps = {}) {
  const defaultRange = useMemo(() => getDefaultDateRange(), [])

  const [timePreset, setTimePreset] = useState<TimePreset>("month")
  const [fromDate, setFromDate] = useState<Date | null>(defaultRange.from)
  const [toDate, setToDate] = useState<Date | null>(defaultRange.to)
  const [searchTerm, setSearchTerm] = useState("")
  const [searchAccountTerm, setSearchAccountTerm] = useState("")
  const [isUpdatingReport, setIsUpdatingReport] = useState(false)
  const [enableTaxRate, setEnableTaxRate] = useState<boolean>(true)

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

  const buildRequestBody = useCallback(
    (payload: NonNullable<typeof reportPayload>): AdSpendReportRequest => ({
      fromDate: payload.fromDate.toLocaleDateString("sv-SE"),
      toDate: payload.toDate.toLocaleDateString("sv-SE"),
      withDetail: payload.withDetail,
    }),
    [],
  )

  // Tự quản lý query riêng
  const { data: userReportData, isLoading: isLoadingUserReport, refetch } =
    useQuery<AdSpendReportResponse | null>({
      queryKey: ["report", "ad-spend", "users", reportPayload?.fromDate, reportPayload?.toDate],
      enabled: Boolean(reportPayload),
      ...queryClientParams,
      queryFn: async () => {
        if (!reportPayload) return null
        const body = buildRequestBody(reportPayload)
        return getAdSpendReportByUser(body)
      },
    })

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

  // Sparkline data từ userReportData
  const sparklineTotals = useMemo(() => userReportData?.totals ?? [], [userReportData])
  const sparklineLabels = useMemo(
    () => sparklineTotals.map((item) => item.date),
    [sparklineTotals],
  )
  const sparklineValues = useMemo(
    () => sparklineTotals.map((item) => item.spend),
    [sparklineTotals],
  )
  const hasSparklineData = sparklineValues.length > 0

  const fetchUserChannels = useCallback(
    async (userId: number) => {
      if (!reportPayload) {
        return []
      }

      const body = buildRequestBody(reportPayload)
      const response = await getAdSpendReportByChannel({
        ...body,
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

  const handleReload = async () => {
    await refetch()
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
    <div className="flex h-full min-w-0 flex-col p-3 bg-white border border-line rounded-df">
      <div className="mb-3 flex flex-col gap-3 md:flex-row items-end md:justify-between">
        <div className="flex-1 grid grid-cols-5 gap-3">
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
          <SearchInput
            onChange={(value) => setSearchTerm(value)}
            placeholder="Nhập tên nhân viên..."
          />
          <SearchInput
            onChange={(value) => setSearchAccountTerm(value)}
            placeholder="Nhập tên hoặc id tài khoản..."
          />
          <ToggleSwitch
            checked={enableTaxRate}
            onChange={(checked) => setEnableTaxRate(checked)}
            label="Áp dụng thuế"
          />
          {/* Reload button */}
          <button
            type="button"
            onClick={handleReload}
            disabled={isLoadingUserReport}
            className="ml-auto mr-0 outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Làm mới dữ liệu"
          >
            <LuRefreshCw size={14} className={isLoadingUserReport ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </button>
        </div>
        {hasPermission(PERMISSIONS.ADMIN_SYSTEM) && (
          <Button
            type="button"
            className="w-full md:w-auto"
            onClick={handleUpdateReport}
            disabled={isUpdatingReport}
          >
            {isUpdatingReport ? "Đang cập nhật..." : "Cập nhật dữ liệu"}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {/* Sparkline Chart */}
        <div className="rounded-df border border-dashed border-blue-200 bg-blue-50/60 p-4 h-[200px]">
          {hasSparklineData ? (
            <SparklineSpendChart labels={sparklineLabels} values={sparklineValues} />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-blue-700">
              Không có dữ liệu xu hướng trong khoảng thời gian này
            </div>
          )}
        </div>

        <div>
          <div className="overflow-hidden rounded-df border border-line">
            <UserSpendTable
              enableTaxRate={enableTaxRate}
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
