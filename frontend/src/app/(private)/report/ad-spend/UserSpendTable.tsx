import clsx from "clsx"
import { Fragment, memo, useCallback, useEffect, useMemo, useState } from "react"
import { LOCALE } from "@/lib/constants"
import { formatViCurrency } from "@/lib/server"
import { HiMinusSm, HiPlusSm } from "react-icons/hi"
import type { AdSpendChannelSummary, AdSpendReportUser } from "@/features/report/types/AdSpend.type"

const getDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

interface UserSpendTableProps {
  enableTaxRate: boolean
  isLoading: boolean
  users: AdSpendReportUser[]
  dateColumns: Date[]
  todayStr: string
  fetchUserChannels?: (userId: number) => Promise<AdSpendChannelSummary[]>
  searchAccountTerm?: string
}

function UserSpendTable({
  enableTaxRate,
  isLoading,
  users,
  dateColumns,
  todayStr,
  fetchUserChannels,
  searchAccountTerm,
}: UserSpendTableProps) {
  const [expandedUsers, setExpandedUsers] = useState<Record<number, boolean>>({})
  const [channelsState, setChannelsState] = useState<
    Record<
      number,
      {
        status: "idle" | "loading" | "success" | "error"
        data?: AdSpendChannelSummary[]
      }
    >
  >({})
  const taxRate = useMemo(() => {
    return enableTaxRate ? 1.1 : 1
  }, [enableTaxRate])
  const columnCount = dateColumns.length + 2
  const normalizedAccountSearchTerm = searchAccountTerm?.trim().toLowerCase() ?? ""

  useEffect(() => {
    setExpandedUsers({})
    setChannelsState({})
  }, [dateColumns])

  const toggleUser = useCallback(
    async (userId: number) => {
      const willExpand = !(expandedUsers[userId] ?? false)

      setExpandedUsers((prev) => ({
        ...prev,
        [userId]: willExpand,
      }))

      if (!willExpand || !fetchUserChannels) {
        return
      }

      if (channelsState[userId]?.status === "success") {
        return
      }

      setChannelsState((prev) => ({
        ...prev,
        [userId]: { status: "loading" },
      }))

      try {
        const data = await fetchUserChannels(userId)
        setChannelsState((prev) => ({
          ...prev,
          [userId]: { status: "success", data },
        }))
      } catch (error) {
        console.error("Failed to fetch channels for user", userId, error)
        setChannelsState((prev) => ({
          ...prev,
          [userId]: { status: "error" },
        }))
      }
    },
    [channelsState, expandedUsers, fetchUserChannels],
  )

  const getOwnerLabel = useCallback((user: AdSpendReportUser) => {
    return user.fullName || `Nhân viên ${user.userId}`
  }, [])

  const renderChannelRowsInline = useCallback(
    (channels: AdSpendChannelSummary[] | undefined, userId: number) => {
      if (!channels || channels.length === 0) {
        return (
          <tr className="bg-blue-50/30 border-t border-b border-line">
            <td colSpan={columnCount} className="px-12 py-4 text-gray-500">
              Không có dữ liệu chi phí theo channel
            </td>
          </tr>
        )
      }

      const filteredChannels = normalizedAccountSearchTerm
        ? channels.filter((channel) => {
          const name = channel.adChannelName || ""
          const providerId = channel.adProviderId || ""
          return (
            name.toLowerCase().includes(normalizedAccountSearchTerm) ||
            providerId.toLowerCase().includes(normalizedAccountSearchTerm) ||
            String(channel.adChannelId).includes(normalizedAccountSearchTerm)
          )
        })
        : channels

      if (filteredChannels.length === 0) {
        return (
          <tr className="bg-blue-50/30 border-t border-b border-line">
            <td colSpan={columnCount} className="px-12 py-4 text-gray-500">
              Không tìm thấy channel phù hợp với từ khóa tìm kiếm
            </td>
          </tr>
        )
      }

      return filteredChannels.map((channel, index) => {
        const dailyMap = new Map(channel.dailySpend.map((d) => [d.date, d.spend]))

        return (
          <tr
            key={`${userId}-${channel.adChannelId}`}
            className="bg-blue-50/40 border-y border-line transition-colors hover:bg-blue-100/40"
          >
            <td
              className="pl-6 pr-4 py-4 z-[2] bg-white min-w-[260px] max-w-[280px] font-medium text-gray-900 border-r border-line"
              style={{ position: "sticky", left: 0 }}
            >
              <div className="flex gap-2">
                <span className="text-[0.8rem] font-medium text-gray-500">{index + 1}.</span>
                <span
                  className="truncate text-[0.8rem]"
                  title={channel.adChannelName || `Channel ${channel.adChannelId}`}
                >
                  {channel.adChannelName || `Channel ${channel.adChannelId}`}
                </span>
              </div>
            </td>
            {dateColumns.map((date, index) => {
              const dateStr = getDateKey(date)
              const isToday = dateStr === todayStr
              const spend = dailyMap.get(dateStr) || 0

              return (
                <td
                  key={`${channel.adChannelId}-${dateStr}`}
                  className={clsx(
                    "px-4 py-4 text-right border-line font-medium text-slate-800 transition-colors",
                    index === 0 ? "border-l-0" : "border-l",
                    isToday && "bg-blue-50/80",
                  )}
                >
                  {spend > 0 ? formatViCurrency(spend) : "-"}
                </td>
              )
            })}
            <td
              className="bg-white px-3 py-4 text-right font-semibold text-gray-900 border-l border-line min-w-[150px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.08)]"
              style={{ position: "sticky", right: 0, zIndex: 1 }}
            >
              {formatViCurrency(channel.totalSpend)}
            </td>
          </tr>
        )
      })
    },
    [columnCount, dateColumns, normalizedAccountSearchTerm, todayStr],
  )

  if (isLoading) {
    return <div className="p-8 text-center text-gray-500">Đang tải...</div>
  }

  if (!users || users.length === 0 || dateColumns.length === 0) {
    return <div className="p-8 text-center text-gray-500">Không có dữ liệu chi phí theo user</div>
  }
  console.log(users.map((user) => user.totalSpend))
  const total = users.reduce((sum, user) => {
    const daily = user.dailySpend.reduce((sum, d) => sum + d.spend, 0)
    return sum + daily
  }, 0)
  console.log( total)
  console.log( users.reduce(
    (sum: number, user: AdSpendReportUser) => sum + user.totalSpend,
    0,
  ) )

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="relative">
        <div className="custom-scrollbar max-h-[500px] overflow-x-auto overflow-y-auto">
          <table className="w-full min-w-max border-separate border-spacing-0 text-sm leading-5">
            <thead
              className="bg-gray-50 border-b border-line"
              style={{ position: "sticky", top: 0, zIndex: 3 }}
            >
              <tr>
                <th
                  className="bg-gray-50 px-3 py-3 text-left text-xs font-semibold text-gray-700 uppercase border-b border-r border-line min-w-[260px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                  style={{ position: "sticky", left: 0, zIndex: 3 }}
                >
                  Tên nhân viên
                </th>
                {dateColumns.map((date, index) => {
                  const dateStr = getDateKey(date)
                  const isToday = dateStr === todayStr
                  return (
                    <th
                      key={dateStr}
                      className={clsx(
                        "px-3 py-3 text-center text-xs border-line border-b font-semibold text-gray-700 uppercase min-w-[100px]",
                        index === 0 ? "border-l-0" : "border-l",
                        isToday && "bg-blue-100",
                      )}
                    >
                      <div className="flex flex-col">
                        <span className="inline-block mb-1">
                          {date.toLocaleDateString(LOCALE, { weekday: "short" })}
                        </span>
                        <span className="text-[0.75rem] font-semibold">
                          {date.toLocaleDateString(LOCALE, {
                            day: "2-digit",
                            month: "2-digit",
                          })}
                        </span>
                      </div>
                    </th>
                  )
                })}
                <th
                  className="bg-gray-50 px-3 py-3 text-right text-xs font-semibold text-gray-700 uppercase min-w-[120px] border-b border-l border-line shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                  style={{ position: "sticky", right: 0, zIndex: 3 }}
                >
                  Tổng cộng
                </th>
              </tr>
            </thead>
            <tbody className="bg-white border-separate border-spacing-0">
              {users.map((user) => {
                const isPlaceholder = user.userId < 0
                if (isPlaceholder) {
                  return null
                }

                const dailyMap = new Map(user.dailySpend.map((d) => [d.date, d.spend]))
                const isExpanded = expandedUsers[user.userId] ?? false
                const state = channelsState[user.userId]
                const ownerLabel = getOwnerLabel(user)

                return (
                  <Fragment key={user.userId}>
                    <tr
                      className={clsx(
                        "transition-colors hover:bg-gray-50",
                        isExpanded && "bg-blue-50/60",
                      )}
                    >
                      <td
                        className="bg-white px-3 py-4 border-r border-line min-w-[300px] max-w-[340px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                        style={{ position: "sticky", left: 0, zIndex: 2 }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleUser(user.userId)}
                          className="outline-none flex w-full items-center gap-3 overflow-hidden text-left"
                        >
                          <span
                            className={clsx(
                              "flex h-4.5 w-4.5 items-center justify-center rounded-full border text-xs font-semibold transition-colors shadow-sm",
                              isExpanded
                                ? "border-blue-500 bg-blue-100 text-blue-600"
                                : "border-slate-200 bg-white text-slate-600 hover:border-blue-400 hover:text-blue-600",
                            )}
                          >
                            {isExpanded ? <HiMinusSm size={16} /> : <HiPlusSm size={16} />}
                          </span>
                          <span
                            className={clsx(
                              "flex-1 truncate font-semibold transition-colors",
                              isExpanded ? "text-blue-700" : "text-slate-700 hover:text-blue-800",
                            )}
                            title={ownerLabel}
                          >
                            {ownerLabel}
                          </span>
                        </button>
                      </td>
                      {dateColumns.map((date, index) => {
                        const dateStr = getDateKey(date)
                        const isToday = dateStr === todayStr
                        const spend = dailyMap.get(dateStr) || 0
                        return (
                          <td
                            key={dateStr}
                            className={clsx(
                              "min-w-[150px] px-4 py-4 text-right border-line font-medium text-slate-800 transition-colors",
                              index === 0 ? "border-l-0" : "border-l",
                              isToday && "bg-blue-50",
                            )}
                          >
                            {spend > 0 ? formatViCurrency(spend * taxRate) : "-"}
                          </td>
                        )
                      })}
                      <td
                        className="bg-white px-3 py-4 text-right font-bold text-green-700 border-l border-line min-w-[150px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)] transition-colors"
                        style={{ position: "sticky", right: 0, zIndex: 2 }}
                      >
                        {formatViCurrency(user.totalSpend * taxRate)}
                      </td>
                    </tr>
                    {isExpanded && (
                      <>
                        {state?.status === "loading" && (
                          <tr className="bg-blue-50/40 border-b border-line">
                            <td colSpan={columnCount} className="px-12 py-4">
                              <div className="flex items-center gap-3 text-blue-600">
                                <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-300 border-t-transparent" />
                                Đang tải dữ liệu channel...
                              </div>
                            </td>
                          </tr>
                        )}
                        {state?.status === "error" && (
                          <tr className="bg-red-50 border-b border-line">
                            <td colSpan={columnCount} className="px-12 py-4 text-red-600">
                              Không thể tải dữ liệu channel. Vui lòng thử lại sau.
                            </td>
                          </tr>
                        )}
                        {state?.status === "success" &&
                          renderChannelRowsInline(state.data, user.userId)}
                        {!state && !fetchUserChannels && (
                          <tr className="bg-amber-50 border-b border-line">
                            <td colSpan={columnCount} className="px-12 py-4 text-amber-700">
                              Chưa cấu hình lấy dữ liệu channel cho user.
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
            <tfoot
              className="bg-gray-50 border-t-2 border-gray-300"
              style={{ position: "sticky", bottom: 0, zIndex: 20 }}
            >
              <tr>
                <td
                  className="bg-gray-50 px-3 py-4 text-xs font-semibold text-gray-700 uppercase border-r border-t border-line min-w-[200px] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                  style={{ position: "sticky", left: 0, zIndex: 4 }}
                >
                  <div className="flex items-center gap-2">Tổng cộng</div>
                </td>
                {dateColumns.map((date, index) => {
                  const dateStr = getDateKey(date)
                  const isToday = dateStr === todayStr
                  const total = users.reduce((sum, user) => {
                    const daily = user.dailySpend.find((d) => d.date === dateStr)
                    return sum + (daily?.spend || 0)
                  }, 0)

                  return (
                    <td
                      key={dateStr}
                      className={clsx(
                        "px-3 py-4 text-right font-bold text-green-700 border-l border-t border-line min-w-[100px]",
                        index === 0 ? "border-l-0" : "border-l",
                        isToday && "bg-blue-100",
                      )}
                    >
                      {total > 0 ? formatViCurrency(total * taxRate) : "-"}
                    </td>
                  )
                })}
                <td
                  className="bg-gray-50 px-3 py-4 text-right font-bold text-red-700 border-l border-t border-line min-w-[120px] shadow-[-2px_0_4px_-2px_rgba(0,0,0,0.1)]"
                  style={{ position: "sticky", right: 0, zIndex: 4 }}
                >
                  {formatViCurrency(
                    users.reduce(
                      (sum: number, user: AdSpendReportUser) => sum + user.totalSpend,
                      0,
                    ) * taxRate,
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}

export default memo(UserSpendTable)
