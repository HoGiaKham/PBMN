"use client"

import { TimePreset } from "@/components/common/chat/conversation-time-filter/types"
import MultiSelectDropdown from "@/components/common/form/dropdown/MultiSelectDropdown"
import {
  getAdChannelsWithUsers,
  getUsersWithAdChannels,
  type AdChannelWithUsers,
  type UserWithAdChannels,
} from "@/features/channel/services/ad-channel-service"
import {
  getAdSpendReport,
  type AdSpendReportResponse,
  type AdSpendReportUser,
} from "@/features/report/services/report-service"
import { useQuery } from "@tanstack/react-query"
import { useEffect, useMemo, useState } from "react"
import { LuArrowLeft } from "react-icons/lu"
import TimeFilter from "./TimeFilter"
import UserSpendTable from "./UserSpendTable"
import AccountSpendTable from "./AccountSpendTable"


// Helper để lấy 7 ngày gần nhất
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

type AdSpendDataProps = {
  onSelectedUserReportChange?: (report: AdSpendReportUser | undefined) => void
  onSelectedUserChange?: (userId: number | null) => void
}

export default function AdSpendData({
  onSelectedUserReportChange,
  onSelectedUserChange,
}: AdSpendDataProps = {}) {
  const defaultRange = useMemo(() => getDefaultDateRange(), [])

  const [selectedUsers, setSelectedUsers] = useState<UserWithAdChannels[]>([])
  const [selectedAdChannels, setSelectedAdChannels] = useState<AdChannelWithUsers[]>([])
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null)
  const [timePreset, setTimePreset] = useState<TimePreset>("month")
  const [fromDate, setFromDate] = useState<Date | null>(defaultRange.from)
  const [toDate, setToDate] = useState<Date | null>(defaultRange.to)

  // Fetch users với adchannels
  const { data: users, isLoading: isLoadingUsers } = useQuery<UserWithAdChannels[]>({
    queryKey: ["ad-channels", "users-with-channels"],
    queryFn: () => getUsersWithAdChannels(),
  })

  // Fetch tất cả adchannels có user kết nối
  const { data: allAdChannels, isLoading: isLoadingChannels } = useQuery<AdChannelWithUsers[]>({
    queryKey: ["ad-channels", "channels-with-users"],
    queryFn: () => getAdChannelsWithUsers(),
  })

  // Tính toán selectedAdChannelIds từ selectedAdChannels (chỉ khai báo 1 lần)
  const selectedAdChannelIds = useMemo(() => {
    return selectedAdChannels.map((ch) => ch.id)
  }, [selectedAdChannels])

  const reportPayload = useMemo(() => {
    if (!fromDate || !toDate) return null

    const selectedUserIds =
      selectedUsers.length > 0 ? selectedUsers.map((u) => u.id) : undefined
    const includeDetail = selectedUserId !== null
    const combinedUserIds = includeDetail
      ? Array.from(new Set([...(selectedUserIds ?? []), selectedUserId!]))
      : selectedUserIds

    return {
      fromDate,
      toDate,
      userIds: combinedUserIds,
      adChannelIds: selectedAdChannelIds.length > 0 ? selectedAdChannelIds : undefined,
      withDetail: includeDetail,
    }
  }, [fromDate, toDate, selectedUsers, selectedAdChannelIds, selectedUserId])

  const { data: adSpendReport, isLoading: isLoadingAdSpend } = useQuery<
    AdSpendReportResponse | null
  >({
    queryKey: [
      "report",
      "ad-spend",
      reportPayload?.fromDate ? reportPayload.fromDate.toISOString() : "no-from",
      reportPayload?.toDate ? reportPayload.toDate.toISOString() : "no-to",
      reportPayload?.userIds && reportPayload.userIds.length > 0
        ? reportPayload.userIds.join("-")
        : "all-users",
      reportPayload?.adChannelIds && reportPayload.adChannelIds.length > 0
        ? reportPayload.adChannelIds.join("-")
        : "all-channels",
      reportPayload?.withDetail ? "detail" : "summary",
    ],
    enabled: !!reportPayload,
    queryFn: () => {
      if (!reportPayload) {
        return Promise.resolve(null)
      }
      return getAdSpendReport(reportPayload)
    },
  })

  const userSpendSummary = useMemo<AdSpendReportUser[]>(
    () => adSpendReport?.users ?? [],
    [adSpendReport],
  )
  const selectedUserReport = selectedUserId
    ? userSpendSummary.find((user) => user.userId === selectedUserId)
    : undefined

  useEffect(() => {
    onSelectedUserChange?.(selectedUserId)
  }, [onSelectedUserChange, selectedUserId])

  useEffect(() => {
    onSelectedUserReportChange?.(selectedUserReport)
  }, [onSelectedUserReportChange, selectedUserReport])

  // Filter adchannels dựa trên users đã chọn
  const availableAdChannels = useMemo(() => {
    if (selectedUsers.length === 0 || !users) return allAdChannels || []

    // Lấy tất cả adChannelIds từ các users đã chọn
    const selectedUserIds = new Set(selectedUsers.map((u) => u.id))
    const allSelectedAdChannelIds = new Set<number>()

    users
      .filter((u) => selectedUserIds.has(u.id))
      .forEach((u) => {
        u.adChannelIds.forEach((id) => allSelectedAdChannelIds.add(id))
      })

    // Filter adchannels mà có trong danh sách adChannelIds của các users đã chọn
    return (allAdChannels || []).filter((ch) => allSelectedAdChannelIds.has(ch.id))
  }, [selectedUsers, users, allAdChannels])

  // Tính toán danh sách các ngày trong khoảng
  const dateColumns = useMemo(() => {
    if (!fromDate || !toDate) return []
    const dates: Date[] = []
    const current = new Date(fromDate)
    current.setHours(0, 0, 0, 0)
    const end = new Date(toDate)
    end.setHours(23, 59, 59, 999)

    while (current <= end) {
      dates.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }
    return dates
  }, [fromDate, toDate])

  // Kiểm tra ngày hôm nay
  const todayStr = useMemo(() => {
     const now = new Date()
     return now.toISOString().split("T")[0]
   }, [])

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setTimePreset(preset)
    setFromDate(from)
    setToDate(to)
  }

  // Khi users thay đổi, filter lại adchannels và giữ lại những adchannels hợp lệ
  const handleUsersChange = (newUsers: UserWithAdChannels[]) => {
    setSelectedUsers(newUsers)

    // Nếu không có user nào được chọn, clear tất cả adchannels
    if (newUsers.length === 0) {
      setSelectedAdChannels([])
      return
    }

    // Tính toán available adChannelIds từ users mới
    const newAvailableIds = new Set<number>()
    newUsers.forEach((u) => {
      u.adChannelIds.forEach((id) => newAvailableIds.add(id))
    })

    // Giữ lại những adchannels vẫn còn trong danh sách mới
    setSelectedAdChannels((prev) => prev.filter((ch) => newAvailableIds.has(ch.id)))
  }

  const handleUserClick = (userId: number) => {
    setSelectedUserId(userId)
  }

  const handleBackToUsers = () => {
    setSelectedUserId(null)
  }

  // Thêm placeholder users vào danh sách nếu số lượng < 5
  const userSpendSummaryWithPlaceholders = useMemo(() => {
    if (!userSpendSummary || userSpendSummary.length === 0) return []
    if (userSpendSummary.length >= 5) return userSpendSummary

    const placeholdersNeeded = 20 - userSpendSummary.length
    const placeholders: AdSpendReportUser[] = Array.from({
      length: placeholdersNeeded,
    }).map((_, idx) => ({
      userId: -idx - 1,
      fullName: "",
      totalSpend: 0,
      dailySpend: [],
      accounts: [],
    }))

    return [...userSpendSummary, ...placeholders]
  }, [userSpendSummary])

  // Thêm placeholder accounts vào danh sách nếu số lượng < 5
  const accountsWithPlaceholders = useMemo(() => {
    if (!selectedUserReport || !selectedUserReport.accounts || selectedUserReport.accounts.length === 0) {
      return []
    }
    if (selectedUserReport.accounts.length >= 5) return selectedUserReport.accounts

    const placeholdersNeeded = 10 - selectedUserReport.accounts.length
    const placeholders = Array.from({ length: placeholdersNeeded }).map((_, idx) => ({
      accountId: -idx - 1, // Negative ID để phân biệt với real accounts
      accountName: "",
      accountProviderId: "",
      totalSpend: 0,
      dailySpend: [],
    }))

    return [...selectedUserReport.accounts, ...placeholders]
  }, [selectedUserReport])

  return (
    <div className="flex flex-col h-full min-w-0">
      {/* Content Section */}
      <div className="flex flex-col flex-1 min-h-0 min-w-0">
        {/* Filters */}
        <div className="space-y-4 mb-4 flex-shrink-0">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="grid grid-cols-2 gap-4 flex-1 min-w-0">
              <div className="min-w-0 relative z-[10]">
                <MultiSelectDropdown
                  label="Chọn Users"
                  options={users || []}
                  value={selectedUsers}
                  onChange={handleUsersChange}
                  getValue={(opt) => opt.id}
                  getLabel={(opt) => opt.fullName || `User ${opt.id}`}
                  placeholder={isLoadingUsers ? "Đang tải..." : "Chọn users..."}
                  allowClear
                  searchable
                />
              </div>
              <div className="min-w-0">
                <MultiSelectDropdown
                  label="Chọn Ad Channels"
                  options={availableAdChannels}
                  value={selectedAdChannels}
                  onChange={setSelectedAdChannels}
                  getValue={(opt) => opt.id}
                  getLabel={(opt) => `${opt.adProviderName} (${opt.adProviderId})`}
                  placeholder={
                    isLoadingChannels
                      ? "Đang tải..."
                      : selectedUsers.length === 0
                        ? "Chọn users trước"
                        : availableAdChannels.length === 0
                          ? "Không có ad channel nào"
                          : "Chọn ad channels..."
                  }
                  allowClear
                  searchable
                  disabled={selectedUsers.length === 0}
                />
              </div>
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
        </div>

        {selectedUserId && (
          <div className="mb-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleBackToUsers}
              className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100"
            >
              <LuArrowLeft className="h-4 w-4" />
              Quay lại danh sách user
            </button>
            {selectedUserReport && (
              <span className="text-sm text-gray-600">
                Đang xem chi tiết: {selectedUserReport.fullName || `User ${selectedUserReport.userId}`}
              </span>
            )}
          </div>
        )}

        {/* Table Content */}
        <div className="flex-1 border border-line rounded-lg overflow-hidden min-h-0 min-w-0 flex flex-col">
          {!selectedUserId ? (
            <UserSpendTable
              isLoading={isLoadingAdSpend}
              users={userSpendSummary}
              usersWithPlaceholders={userSpendSummaryWithPlaceholders}
              dateColumns={dateColumns}
              todayStr={todayStr}
              onUserClick={handleUserClick}
            />
          ) : (
            <AccountSpendTable
              isLoading={isLoadingAdSpend}
              userReport={selectedUserReport}
              accountsWithPlaceholders={accountsWithPlaceholders}
              dateColumns={dateColumns}
              todayStr={todayStr}
              hasSelectedUser={!!selectedUserId}
            />
          )}
        </div>
      </div>
    </div>
  )
}
