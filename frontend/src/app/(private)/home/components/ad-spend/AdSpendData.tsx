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
import { formatViCurrency } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import clsx from "clsx"
import { useMemo, useState } from "react"
import { LuArrowLeft, LuDollarSign, LuUsers } from "react-icons/lu"
import AccountSpendChart from "./AccountSpendChart"
import TimeFilter from "./TimeFilter"



type TabType = "user" | "account"

// Helper để tính ngày đầu tháng và cuối tháng
function getDefaultDateRange() {
  const now = new Date()
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)
  return {
    from: firstDayOfMonth,
    to: lastDayOfMonth,
  }
}

export default function AdSpendData() {
  const defaultRange = useMemo(() => getDefaultDateRange(), [])

  const [selectedUsers, setSelectedUsers] = useState<UserWithAdChannels[]>([])
  const [selectedAdChannels, setSelectedAdChannels] = useState<AdChannelWithUsers[]>([])
  const [activeTab, setActiveTab] = useState<TabType>("user")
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
    const includeDetail = activeTab === "account" && selectedUserId !== null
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
  }, [fromDate, toDate, selectedUsers, selectedAdChannelIds, activeTab, selectedUserId])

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
    setActiveTab("account")
  }

  const handleBackToUsers = () => {
    setActiveTab("user")
    setSelectedUserId(null)
  }

  // Thêm placeholder users vào danh sách nếu số lượng < 5
  const userSpendSummaryWithPlaceholders = useMemo(() => {
    if (!userSpendSummary || userSpendSummary.length === 0) return []
    if (userSpendSummary.length >= 5) return userSpendSummary

    const placeholdersNeeded = 5 - userSpendSummary.length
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

    const placeholdersNeeded = 5 - selectedUserReport.accounts.length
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
      {/* Tabs & Content Section */}
      <div className="flex flex-col flex-1 min-h-0 min-w-0">
        {/* Tabs */}
        <div className="flex items-center gap-4 mb-4 border-b border-line flex-shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("user")}
            className={clsx(
              "px-4 py-2 font-medium text-sm transition-colors relative -mb-px",
              activeTab === "user"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-600 hover:text-gray-800",
            )}
          >
            <LuUsers className="inline-block w-4 h-4 mr-2" />
            Theo User
          </button>
          <button
            type="button"
            onClick={() => {
              if (selectedUserId) {
                setActiveTab("account")
              }
            }}
            className={clsx(
              "px-4 py-2 font-medium text-sm transition-colors relative -mb-px",
              activeTab === "account"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-600 hover:text-gray-800",
              !selectedUserId && "opacity-50 cursor-not-allowed",
            )}
            disabled={!selectedUserId}
          >
            Theo Tài khoản
            {selectedUserId && activeTab === "account" && (
              <LuArrowLeft
                className="inline-block w-4 h-4 ml-2 cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  handleBackToUsers()
                }}
              />
            )}
          </button>
        </div>

        {/* Filters - Inside Tab Content */}
        <div className="space-y-4 mb-4 flex-shrink-0">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="grid grid-cols-2 gap-4 flex-1 min-w-0">
              <div className="min-w-0">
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

        {/* Table Content */}
        <div className="flex-1 border border-line rounded-lg overflow-hidden min-h-0 min-w-0 flex flex-col">
          {activeTab === "user" ? (
            /* User Table */
            <div className="flex-1 w-full overflow-hidden min-h-0 flex flex-col">
              {isLoadingAdSpend ? (
                <div className="p-8 text-center text-gray-500">Đang tải...</div>
              ) : userSpendSummary && userSpendSummary.length > 0 && dateColumns.length > 0 ? (
                <div className="flex flex-col h-full overflow-hidden">
                  <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar min-h-0">
                    <table className="w-full min-w-max h-full">
                      <thead className="bg-gray-50 border-b border-line sticky top-0 z-20">
                        <tr>
                          <th className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                            Tên nhân viên
                          </th>
                          {dateColumns.map((date) => {
                            const dateStr = date.toISOString().split("T")[0]
                            const isToday = dateStr === todayStr
                            return (
                              <th
                                key={dateStr}
                                className={clsx(
                                  "px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase min-w-[100px]",
                                  isToday && "bg-blue-100 border-l border-r border-line",
                                )}
                              >
                                <div className="flex flex-col">
                                  <span>
                                    {date.toLocaleDateString("vi-VN", { weekday: "short" })}
                                  </span>
                                  <span className="text-[10px] font-normal">
                                    {date.toLocaleDateString("vi-VN", {
                                      day: "2-digit",
                                      month: "2-digit",
                                    })}
                                  </span>
                                </div>
                              </th>
                            )
                          })}
                          <th className="sticky right-0 z-40 bg-gray-50 px-3 py-2 text-right text-xs font-semibold text-gray-700 uppercase min-w-[120px] border-l border-line shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                            Tổng cộng
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-line border-separate border-spacing-0">
                        {userSpendSummaryWithPlaceholders.map((user) => {
                          const isPlaceholder = user.userId < 0
                          const dailyMap = new Map(user.dailySpend.map((d) => [d.date, d.spend]))
                          return (
                            <tr
                              key={user.userId}
                              className={clsx("transition-colors hover:bg-gray-50")}
                            >
                              <td className="sticky left-0 z-30 bg-white hover:bg-gray-50 px-3 py-2 text-sm border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                                {!isPlaceholder && (
                                  <button
                                    type="button"
                                    onClick={() => handleUserClick(user.userId)}
                                    className="text-blue-600 hover:text-blue-800 hover:underline font-medium cursor-pointer text-left"
                                  >
                                    {user.fullName || `User ${user.userId}`}
                                  </button>
                                )}
                              </td>
                              {dateColumns.map((date) => {
                                const dateStr = date.toISOString().split("T")[0]
                                const isToday = dateStr === todayStr
                                const spend = dailyMap.get(dateStr) || 0
                                return (
                                  <td
                                    key={dateStr}
                                    className={clsx(
                                      "px-3 py-2 text-right border-l border-line text-[0.775rem]",
                                      isToday && "bg-blue-50",
                                    )}
                                  >
                                    {spend > 0 ? formatViCurrency(spend) : "-"}
                                  </td>
                                )
                              })}
                              <td className="sticky right-0 z-30 bg-white hover:bg-gray-50 px-3 py-2 text-right text-sm font-semibold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                                {formatViCurrency(user.totalSpend)}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                      <tfoot className="bg-gray-50 border-t-2 border-gray-300 sticky bottom-0 z-20">
                        <tr>
                          <td className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-[0.775rem] font-semibold text-gray-900 border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                            <div className="flex items-center gap-2">Tổng cộng</div>
                          </td>
                          {dateColumns.map((date) => {
                            const dateStr = date.toISOString().split("T")[0]
                            const isToday = dateStr === todayStr
                            const total = userSpendSummary.reduce((sum, user) => {
                              const daily = user.dailySpend.find((d) => d.date === dateStr)
                              return sum + (daily?.spend || 0)
                            }, 0)
                            return (
                              <td
                                key={dateStr}
                                className={clsx(
                                  "px-3 py-3 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[100px]",
                                  isToday && "bg-blue-100",
                                )}
                              >
                                {total > 0 ? formatViCurrency(total) : "-"}
                              </td>
                            )
                          })}
                          <td className="sticky right-0 z-40 bg-gray-50 px-3 py-2 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                            {formatViCurrency(
                              userSpendSummary.reduce(
                                (sum: number, user: AdSpendReportUser) =>
                                  sum + user.totalSpend,
                                0,
                              ),
                            )}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500">
                  Không có dữ liệu chi phí theo user
                </div>
              )}
            </div>
          ) : (
            /* Account Table */
            <div className="flex-1 w-full overflow-hidden min-h-0 flex flex-col">
              {isLoadingAdSpend ? (
                <div className="p-8 text-center text-gray-500">Đang tải...</div>
              ) : selectedUserReport && dateColumns.length > 0 ? (
                <div className="flex flex-col h-full overflow-hidden">
                  {/* User Info Header */}
                  <div className="bg-blue-50 border-b border-line px-3 py-2 flex-shrink-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm text-gray-600">User</div>
                        <div className="text-lg font-semibold text-gray-900">
                          {selectedUserReport.fullName || `User ${selectedUserReport.userId}`}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-600">Tổng chi phí</div>
                        <div className="text-xl font-bold text-blue-700">
                          {formatViCurrency(selectedUserReport.totalSpend)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Accounts Table với nhiều cột ngày */}
                  {selectedUserReport.accounts && selectedUserReport.accounts.length > 0 ? (
                    <div className="flex-1 overflow-x-auto overflow-y-auto min-h-0">
                      <table className="w-full min-w-max">
                        <thead className="bg-gray-50 border-b border-line sticky top-0 z-20">
                          <tr>
                            <th className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                              Tên Account
                            </th>
                            <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase min-w-[150px] border-r border-line">
                              Provider ID
                            </th>
                            {dateColumns.map((date) => {
                              const dateStr = date.toISOString().split("T")[0]
                              const isToday = dateStr === todayStr
                              return (
                                <th
                                  key={dateStr}
                                  className={clsx(
                                    "px-3 py-3 text-center text-xs font-semibold text-gray-700 uppercase min-w-[100px]",
                                    isToday && "bg-blue-100",
                                  )}
                                >
                                  <div className="flex flex-col">
                                    <span>
                                      {date.toLocaleDateString("vi-VN", { weekday: "short" })}
                                    </span>
                                    <span className="text-[10px] font-normal">
                                      {date.toLocaleDateString("vi-VN", {
                                        day: "2-digit",
                                        month: "2-digit",
                                      })}
                                    </span>
                                  </div>
                                </th>
                              )
                            })}
                            <th className="sticky right-0 z-40 bg-gray-50 px-3 py-2 text-right text-xs font-semibold text-gray-700 uppercase min-w-[120px] border-l border-line shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                              Tổng cộng
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-line">
                          {accountsWithPlaceholders.map((account) => {
                            const isPlaceholder = account.accountId < 0
                            const dailyMap = new Map(
                              account.dailySpend.map((d) => [d.date, d.spend]),
                            )
                            return (
                              <tr
                                key={account.accountId}
                                className={clsx(
                                  "transition-colors",
                                  isPlaceholder
                                    ? "opacity-0 pointer-events-none"
                                    : "hover:bg-gray-50",
                                )}
                              >
                                <td className="sticky left-0 z-30 bg-white hover:bg-gray-50 px-3 py-2 text-sm font-medium text-gray-900 border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                                  {!isPlaceholder &&
                                    (account.accountName || `Account ${account.accountId}`)}
                                </td>
                                <td className="px-3 py-2 text-sm text-gray-600 min-w-[150px] border-r border-line">
                                  {!isPlaceholder && account.accountProviderId}
                                </td>
                                {dateColumns.map((date) => {
                                  const dateStr = date.toISOString().split("T")[0]
                                  const isToday = dateStr === todayStr
                                  const spend = dailyMap.get(dateStr) || 0
                                  return (
                                    <td
                                      key={dateStr}
                                      className={clsx(
                                        "px-3 py-3 text-right text-sm border-l border-line",
                                        isToday && "bg-blue-50",
                                      )}
                                    >
                                      {spend > 0 ? formatViCurrency(spend) : "-"}
                                    </td>
                                  )
                                })}
                                <td className="sticky right-0 z-30 bg-white hover:bg-gray-50 px-3 py-2 text-right text-sm font-semibold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                                  {formatViCurrency(account.totalSpend)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                        <tfoot className="bg-gray-50 border-t-2 border-gray-300 sticky bottom-0 z-20">
                          <tr>
                            <td
                              colSpan={2}
                              className="sticky left-0 z-40 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-900 border-r border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                            >
                              <div className="flex items-center gap-2">
                                <LuDollarSign className="w-4 h-4 text-blue-600" />
                                Tổng cộng
                              </div>
                            </td>
                            {dateColumns.map((date) => {
                              const dateStr = date.toISOString().split("T")[0]
                              const isToday = dateStr === todayStr
                              const total = (selectedUserReport.accounts ?? [])
                                .filter((acc) => acc.accountId >= 0) // Chỉ tính real accounts
                                .reduce((sum, account) => {
                                  const daily = account.dailySpend.find((d) => d.date === dateStr)
                                  return sum + (daily?.spend || 0)
                                }, 0)
                              return (
                                <td
                                  key={dateStr}
                                  className={clsx(
                                    "px-3 py-3 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[100px]",
                                    isToday && "bg-blue-100",
                                  )}
                                >
                                  {total > 0 ? formatViCurrency(total) : "-"}
                                </td>
                              )
                            })}
                            <td className="sticky right-0 z-40 bg-gray-50 px-3 py-2 text-right text-sm font-bold text-gray-900 border-l border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                              {formatViCurrency(
                                (selectedUserReport.accounts ?? [])
                                  .filter((acc) => acc.accountId >= 0) // Chỉ tính real accounts
                                  .reduce((sum: number, account) => sum + account.totalSpend, 0),
                              )}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-gray-500">Không có dữ liệu account</div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500">
                  {selectedUserId ? "Không có dữ liệu" : "Vui lòng chọn user từ tab 'Theo User'"}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Chart Section */}
        {activeTab === "account" && selectedUserReport && selectedUserReport.accounts && selectedUserReport.accounts.length > 0 && (
          <div className="mt-6 flex-shrink-0">
            <AccountSpendChart
              accounts={selectedUserReport.accounts.map((acc) => ({
                accountId: acc.accountId,
                accountName: acc.accountName,
                accountProviderId: acc.accountProviderId,
                totalSpend: acc.totalSpend,
              }))}
              title={`Top 20 Accounts - ${selectedUserReport.fullName || `User ${selectedUserReport.userId}`}`}
            />
          </div>
        )}
      </div>
    </div>
  )
}
