"use client"

import React, { useState, useCallback, useMemo } from "react"
import { LuLoader } from "react-icons/lu"
import { useTelesalesTasksQuery } from "@/hooks/queries/useTelesalesTasksQuery"
import { useTelesalesUserSettingsQuery, useTaskStatisticsQuery } from "@/hooks/queries/useTelesalesDataQuery"
import { TelesalesTask, SearchTelesalesTaskDto } from "@/features/telesales/types"
import { searchTelesalesTasks } from "@/features/telesales/services/telesales-task.service"
import TelesalesTaskTable from "./components/TelesalesTaskTable"
import AdvancedSearch, { AdvancedSearchFilters } from "./components/AdvancedSearch"
import CreateTaskModal from "./components/CreateTaskModal"
import { MdAdd } from "react-icons/md"
import clsx from "clsx"


export default function TelesalePage() {
  const [filters, setFilters] = useState<AdvancedSearchFilters>({})
  const [page, setPage] = useState(1)
  const [allTasks, setAllTasks] = useState<any[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false)

  // Load user settings (groups, flows, activities mapping, statuses)
  const { data: userSettings } = useTelesalesUserSettingsQuery()

  // Load task statistics
  const { data: statistics } = useTaskStatisticsQuery()

  // Handle status badge click - toggle statusId in filters
  const handleStatusBadgeClick = useCallback(
    (statusId: string) => {
      setFilters((prev) => {
        const currentStatusIds = prev.statusIds || []
        const isSelected = currentStatusIds.includes(statusId)

        if (isSelected) {
          // Remove statusId from filters
          const newStatusIds = currentStatusIds.filter((id) => id !== statusId)
          return {
            ...prev,
            statusIds: newStatusIds.length > 0 ? newStatusIds : undefined,
          }
        } else {
          // Add statusId to filters
          return {
            ...prev,
            statusIds: [...currentStatusIds, statusId],
          }
        }
      })
    },
    []
  )

  // Build query params - convert statusIds to statusId if only one selected (for backward compatibility)
  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => {
      const params: SearchTelesalesTaskDto = {
        ...filters,
        page: 1, // Always start from page 1 when filters change
        limit: 20,
      }

      // If statusIds has only one item, also set statusId for backward compatibility
      if (filters.statusIds && filters.statusIds.length === 1) {
        params.statusId = filters.statusIds[0]
      }

      return params
    },
    [filters]
  )

  // Query for initial load or when filters change
  const { data, isLoading, refetch, isRefetching } = useTelesalesTasksQuery(queryParams)

  // Update allTasks when data changes (only for page 1, which is when filters change)
  React.useEffect(() => {
    if (data?.data && page === 1) {
      // Reset when filters change or initial load
      setAllTasks(data.data)
      setHasMore(data.data.length === 20 && data.data.length < (data.total || 0))
    }
  }, [data, page])

  // Update when refetch completes (to handle refresh case)
  React.useEffect(() => {
    if (data?.data && page === 1 && !isRefetching && !isLoading) {
      // Update allTasks when refetch completes
      setAllTasks(data.data)
      setHasMore(data.data.length === 20 && data.data.length < (data.total || 0))
    }
  }, [data, page, isRefetching, isLoading])

  // Reset page when filters change
  React.useEffect(() => {
    setPage(1)
  }, [filters])

  const handleFiltersChange = useCallback((newFilters: AdvancedSearchFilters) => {
    setFilters(newFilters)
  }, [])

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoading) return

    const nextPage = page + 1

    // Fetch next page
    const nextPageParams: SearchTelesalesTaskDto = {
      ...filters,
      page: nextPage,
      limit: 20,
    }

    try {
      const result = await searchTelesalesTasks(nextPageParams)

      if (result.data) {
        setAllTasks((prev) => {
          // Tạo Set các task IDs đã có để tránh duplicate
          const existingTaskIds = new Set(prev.map((task) => task.id))
          
          // Filter ra các task mới chưa có trong danh sách hiện tại
          const uniqueNewTasks = result.data.filter(
            (task) => !existingTaskIds.has(task.id)
          )
          
          // Nếu có task mới, thêm vào danh sách
          const newTasks = uniqueNewTasks.length > 0 
            ? [...prev, ...uniqueNewTasks]
            : prev
          
          // Cập nhật hasMore: nếu số task mới < limit hoặc tổng số task đã đạt total
          setHasMore(
            uniqueNewTasks.length === 20 &&
            newTasks.length < (result.total || 0)
          )
          
          return newTasks
        })
        setPage(nextPage)
      } else {
        setHasMore(false)
      }
    } catch (error) {
      console.error("Failed to load more tasks:", error)
    }
  }, [filters, page, hasMore, isLoading])

  const handleRefresh = useCallback(async () => {
    setPage(1)
    setAllTasks([])
    setHasMore(true)
    const result = await refetch()
    // Manually update allTasks after refetch completes
    if (result.data?.data) {
      setAllTasks(result.data.data)
      setHasMore(
        result.data.data.length === 20 &&
        result.data.data.length < (result.data.total || 0)
      )
    }
  }, [refetch])

  const loading = isLoading || isRefetching

  const handleTaskUpdated = useCallback((updatedTask: TelesalesTask) => {
    setAllTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
    )
  }, [])

  const handleCreateTaskSuccess = useCallback(() => {
    // Refresh data sau khi tạo task thành công
    handleRefresh()
  }, [handleRefresh])

  return (
    <div className="h-full flex flex-col">
      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col bg-slate-50">
        <div className="p-3 space-y-3">

          {/* Advanced Search */}
          <AdvancedSearch
            filters={filters}
            onFiltersChange={handleFiltersChange}
            userSettings={userSettings}
            loading={loading}
            onRefresh={handleRefresh}
          />

          {statistics?.statistics && statistics?.statistics?.length > 0 && (
            <div className="bg-white border border-line rounded-md p-3">
              <div className="flex flex-wrap gap-2">
                {statistics.statistics.map((stat) => {
                  const isSelected = filters.statusIds?.includes(stat.statusId);
                  const pending = Number(stat.pendingInteractionCount);

                  // Format pending number
                  const formattedPending =
                    pending >= 10000
                      ? `${Math.floor(pending / 1000)}k+`
                      : pending >= 1000
                        ? `${(pending / 1000).toFixed(1).replace(".0", "")}k`
                        : pending >= 100
                          ? "99+"
                          : pending;

                  return (
                    <button
                      key={stat.statusId}
                      type="button"
                      tabIndex={-1}
                      onClick={() => handleStatusBadgeClick(stat.statusId)}
                      className={clsx(
                        "group outline-none relative flex items-center rounded-sm border text-[11px] font-medium transition-all",
                        isSelected
                          ? "bg-blue-50 border-blue-400 text-blue-700 shadow-sm"
                          : "bg-white border-gray-200 text-slate-700 hover:bg-gray-50"
                      )}
                    >
                      {/* total count */}
                      <p className={clsx("font-semibold text-[10px] py-1 px-3 select-none")}>
                        {stat.totalCount}
                      </p>

                      {/* label */}
                      <p
                        className={clsx(
                          "flex items-center justify-between font-semibold pl-2 py-1 border-l transition-all select-none",
                          pending ? "pr-2" : "pr-4",
                          isSelected
                            ? "border-blue-400 text-blue-700"
                            : "border-gray-200 text-gray-700"
                        )}
                      >
                        <span className="relative top-[0.5px]">
                          {stat.statusLabel}
                        </span>
                        {/* pending notify badge */}
                        {pending > 0 && (
                          <span className="ml-2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-[1px] rounded-full shadow-sm min-w-[16px] text-center">
                            {formattedPending}
                          </span>
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}




          {/* Selected Tasks Info */}
          {selectedTaskIds.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 flex items-center justify-between">
              <span className="text-sm text-blue-700">
                Đã chọn {selectedTaskIds.length} task{selectedTaskIds.length > 1 ? "s" : ""}
              </span>
              <button
                onClick={() => {
                  // TODO: Implement batch action
                  console.log("Selected tasks:", selectedTaskIds)
                }}
                className="text-sm px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Thực hiện tác vụ
              </button>
            </div>
          )}

          {/* Table */}
          <TelesalesTaskTable
            tasks={allTasks}
            loading={loading}
            userSettings={userSettings}
            onSelectedTasksChange={setSelectedTaskIds}
            onTaskUpdated={handleTaskUpdated}
          />

          {/* Load More Button */}
          {hasMore && !loading && (
            <div className="flex justify-center pb-4">
              <button
                onClick={handleLoadMore}
                className="px-4 py-1 font-semibold text-[0.8rem] rounded-full border border-line bg-white hover:bg-gray-50 transition-colors text-gray-700 flex items-center gap-2"
              >
                Tải thêm
              </button>
            </div>
          )}

          {/* Loading More Indicator */}
          {loading && page > 1 && (
            <div className="flex justify-center pb-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <LuLoader size={16} className="animate-spin" />
                Đang tải thêm...
              </div>
            </div>
          )}

          {/* End of list */}
          {!hasMore && allTasks.length > 0 && (
            <div className="text-center pb-4 text-sm text-gray-500 italic">
              Đã hiển thị tất cả {allTasks.length} kết quả
            </div>
          )}
        </div>
      </div>

      {/* Fixed Create Task Button */}
      <button
        onClick={() => setIsCreateTaskModalOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 bg-primary text-white rounded-full shadow-lg hover:bg-primary-dark transition-colors font-medium"
        title="Tạo tác nghiệp mới"
      >
        <MdAdd size={20} />
        <span>Tạo tác nghiệp</span>
      </button>

      {/* Create Task Modal */}
      <CreateTaskModal
        isOpen={isCreateTaskModalOpen}
        onClose={() => setIsCreateTaskModalOpen(false)}
        onSuccess={handleCreateTaskSuccess}
        userSettings={userSettings}
      />
    </div>
  )
}
