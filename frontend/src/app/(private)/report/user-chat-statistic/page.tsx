"use client"

import {
  getUserChatStatistic,
  getGroups,
  getChannels,
} from "@/features/report/services/report-service"
import type {
  UserChatStatisticRequest,
  UserChatStatisticResponse,
  GroupListItem,
  ChannelListItem,
} from "@/features/report/types/UserChatStatistic.type"
import { queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { useState, useMemo, useEffect } from "react"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import TimeFilter from "./TimeFilter"
import UserChatStatisticTable from "./UserChatStatisticTable"
import DonutChart from "./DonutChart"
import { LuMessageSquare } from "react-icons/lu"
import clsx from "clsx"

function UserChatStatisticPageSkeleton() {
  return (
    <div className="w-full">
      <div className="space-y-4 bg-slate-50 p-content">
        <div className="rounded-lg border border-line bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="h-6 w-48 animate-pulse rounded bg-slate-200/80" />
            <span className="h-10 w-[280px] animate-pulse rounded bg-slate-200/80" />
          </div>
          <div className="overflow-hidden rounded-lg border border-dashed border-slate-200">
            <div className="h-[400px] w-full animate-pulse bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function UserChatStatisticPage() {
  const [selectedPreset, setSelectedPreset] = useState<TimePreset>("today")
  const [selectedFromDate, setSelectedFromDate] = useState<Date | null>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  })
  const [selectedToDate, setSelectedToDate] = useState<Date | null>(() => new Date())
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)
  // Track checked users: Map<groupId, Set<userId>>
  const [checkedUsers, setCheckedUsers] = useState<Map<string, Set<string>>>(new Map())

  // Load groups
  const { data: groupsData } = useQuery({
    queryKey: ["report", "user-chat-statistic", "groups"],
    ...queryClientParams,
    queryFn: async () => getGroups(),
  })

  // Load channels based on selected group
  const { data: channelsData } = useQuery({
    queryKey: ["report", "user-chat-statistic", "channels", selectedGroupId || "all"],
    enabled: Boolean(selectedGroupId),
    ...queryClientParams,
    queryFn: async () => getChannels(selectedGroupId || undefined),
  })

  // Set first group as selected when groups load
  useEffect(() => {
    if (groupsData && groupsData.groups.length > 0 && !selectedGroupId) {
      setSelectedGroupId(groupsData.groups[0].groupId)
    }
  }, [groupsData, selectedGroupId])

  // Reset channel when group changes
  useEffect(() => {
    setSelectedChannelId(null)
  }, [selectedGroupId])

  const reportParams = useMemo<UserChatStatisticRequest | null>(() => {
    if (!selectedFromDate || !selectedToDate) return null
    return {
      fromDate: selectedFromDate,
      toDate: selectedToDate,
      groupId: selectedGroupId || undefined,
      channelId: selectedChannelId || undefined,
    }
  }, [selectedFromDate, selectedToDate, selectedGroupId, selectedChannelId])

  const { data, isLoading, error } = useQuery<UserChatStatisticResponse | null>({
    queryKey: reportParams
      ? [
          "report",
          "user-chat-statistic",
          reportParams.fromDate.toISOString(),
          reportParams.toDate.toISOString(),
          reportParams.groupId || "all-groups",
          reportParams.channelId || "all-channels",
        ]
      : ["report", "user-chat-statistic", "no-params"],
    enabled: Boolean(reportParams),
    ...queryClientParams,
    queryFn: async () => {
      if (!reportParams) return null
      return getUserChatStatistic(reportParams)
    },
  })

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    setSelectedPreset(preset)
    setSelectedFromDate(from)
    setSelectedToDate(to)
  }

  // Set selected group khi data load xong và init checked users
  useMemo(() => {
    if (data && data.groups && data.groups.length > 0) {
      // Initialize checked users - tất cả user đều checked mặc định
      setCheckedUsers((prevCheckedUsers) => {
        const newCheckedUsers = new Map(prevCheckedUsers)
        data.groups.forEach((group) => {
          if (!newCheckedUsers.has(group.groupId)) {
            const userIds = new Set(group.users.map((u) => u.userId))
            newCheckedUsers.set(group.groupId, userIds)
          }
        })
        return newCheckedUsers
      })
    }
  }, [data])

  const selectedGroup = useMemo(() => {
    if (!data || !selectedGroupId) return null
    return data.groups.find((g) => g.groupId === selectedGroupId) || null
  }, [data, selectedGroupId])

  // Tính toán lại dữ liệu dựa trên checked users
  const filteredGroupData = useMemo(() => {
    if (!selectedGroup) return null

    const checkedUserIds = checkedUsers.get(selectedGroup.groupId) || new Set<string>()

    // Filter users được checked để tính toán
    const checkedUsersList = selectedGroup.users.filter((u) => checkedUserIds.has(u.userId))

    if (checkedUsersList.length === 0) {
      // Nếu không có user nào được checked, trả về với totalMessages = 0
      return {
        ...selectedGroup,
        totalMessages: 0,
        users: selectedGroup.users.map((u) => ({ ...u, percentage: 0 })),
      }
    }

    // Tính lại totalMessages từ các user được checked
    const newTotalMessages = checkedUsersList.reduce((sum, u) => sum + u.messageCount, 0)

    // Tính lại percentage cho TẤT CẢ users (KHÔNG filter, giữ nguyên tất cả users)
    // Users không được checked sẽ có percentage = 0 nhưng vẫn hiển thị trong table
    const usersWithRecalculatedPercentage = selectedGroup.users.map((user) => {
      const isChecked = checkedUserIds.has(user.userId)
      if (!isChecked) {
        // User không được checked: giữ nguyên trong list, chỉ set percentage = 0
        return {
          ...user,
          percentage: 0,
        }
      }
      // User được checked: tính lại percentage dựa trên totalMessages mới
      const percentage = newTotalMessages > 0 ? (user.messageCount / newTotalMessages) * 100 : 0
      return {
        ...user,
        percentage: Number(percentage.toFixed(2)),
      }
    })

    return {
      ...selectedGroup,
      totalMessages: newTotalMessages,
      users: usersWithRecalculatedPercentage,
    }
  }, [selectedGroup, checkedUsers])

  const handleUserCheckChange = (userId: string, checked: boolean) => {
    if (!selectedGroupId) return

    const newCheckedUsers = new Map(checkedUsers)
    const groupCheckedUsers = new Set(newCheckedUsers.get(selectedGroupId) || [])

    if (checked) {
      groupCheckedUsers.add(userId)
    } else {
      groupCheckedUsers.delete(userId)
    }

    newCheckedUsers.set(selectedGroupId, groupCheckedUsers)
    setCheckedUsers(newCheckedUsers)
  }

  if (isLoading) {
    return <UserChatStatisticPageSkeleton />
  }

  if (error) {
    return (
      <div className="p-content">
        <div className="rounded-df border border-red-200 text-sm bg-red-50 p-3 text-red-700">
          Không thể tải dữ liệu thống kê tin nhắn
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      {/* Header với filter */}
      <div className="border-b border-line bg-white px-4 py-content shadow">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
              <LuMessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-900">
                Thống kê tin nhắn theo người dùng
              </h1>
              <p className="text-sm text-gray-500">
                Xem số lượng tin nhắn và tỉ lệ phần trăm của từng người dùng
              </p>
            </div>
          </div>
          <TimeFilter
            selectedPreset={selectedPreset}
            selectedFromDate={selectedFromDate}
            selectedToDate={selectedToDate}
            onTimeRangeChange={handleTimeRangeChange}
          />
        </div>

        {/* Filter Group and Channel */}
        <div className="flex items-center gap-4">
          {/* Group Filter */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
              Nhóm:
            </label>
            <select
              value={selectedGroupId || ""}
              onChange={(e) => setSelectedGroupId(e.target.value || null)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-w-[200px]"
            >
              <option value="">Tất cả nhóm</option>
              {groupsData?.groups.map((group) => (
                <option key={group.groupId} value={group.groupId}>
                  {group.groupName}
                </option>
              ))}
            </select>
          </div>

          {/* Channel Filter */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 whitespace-nowrap">
              Kênh:
            </label>
            <select
              value={selectedChannelId || ""}
              onChange={(e) => setSelectedChannelId(e.target.value || null)}
              disabled={!selectedGroupId || !channelsData}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 min-w-[200px] disabled:bg-gray-100 disabled:cursor-not-allowed"
            >
              <option value="">Tất cả kênh</option>
              {channelsData?.channels.map((channel) => (
                <option key={channel.channelId} value={channel.channelId}>
                  {channel.providerName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-slate-50">
        <div className="overflow-y-auto">
          <div className="space-y-4 p-content">
            {/* Selected Group Content */}
            {filteredGroupData && (
              <>
                {/* Summary - Compact */}
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <span>
                    <span className="font-semibold text-gray-700">Tổng số tin nhắn:</span>{" "}
                    {filteredGroupData.totalMessages.toLocaleString("vi-VN")}
                  </span>
                  <span>
                    <span className="font-semibold text-gray-700">Số người dùng:</span>{" "}
                    {filteredGroupData.users.length}
                  </span>
                  {data && (
                    <span>
                      <span className="font-semibold text-gray-700">Khoảng thời gian:</span>{" "}
                      {new Date(data.range.fromDate).toLocaleDateString("vi-VN")} -{" "}
                      {new Date(data.range.toDate).toLocaleDateString("vi-VN")}
                    </span>
                  )}
                </div>

                {/* Chart and Table */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Donut Chart */}
                  <div className="rounded-lg border border-line bg-white p-5">
                    <div className="mb-4">
                      <h2 className="text-sm font-semibold text-gray-700">
                        Biểu đồ tỉ lệ - {filteredGroupData.groupName}
                      </h2>
                    </div>
                    <DonutChart group={filteredGroupData} />
                  </div>

                  {/* Table */}
                  <div className="rounded-lg border border-line bg-white p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-gray-700">
                        Chi tiết theo người dùng
                      </h2>
                    </div>
                    <UserChatStatisticTable
                      isLoading={isLoading}
                      group={filteredGroupData}
                      checkedUsers={checkedUsers.get(selectedGroupId || "") || new Set()}
                      onUserCheckChange={handleUserCheckChange}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Empty State */}
            {data && (!data.groups || data.groups.length === 0) && (
              <div className="rounded-lg border border-line bg-white p-8">
                <div className="text-center text-gray-500">
                  <p className="text-sm">Không có dữ liệu thống kê trong khoảng thời gian này</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}