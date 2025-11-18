"use client"

import React, { useState, useCallback, useMemo } from "react"
import { LuLoader } from "react-icons/lu"
import { useTelesalesTasksQuery } from "@/hooks/queries/useTelesalesTasksQuery"
import { useTelesalesStatusesQuery, useUsersQuery } from "@/hooks/queries/useTelesalesDataQuery"
import { TelesalesTask, SearchTelesalesTaskDto } from "@/features/telesales/types"
import TelesalesTaskTable from "./components/TelesalesTaskTable"
import AdvancedSearch, { AdvancedSearchFilters } from "./components/AdvancedSearch"


export default function TelesalePage() {
  const [filters, setFilters] = useState<AdvancedSearchFilters>({})
  const [page, setPage] = useState(1)
  const [allTasks, setAllTasks] = useState<any[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])

  // Load statuses and users for dropdowns
  const { data: statuses = [] } = useTelesalesStatusesQuery(true)
  const { data: users = [] } = useUsersQuery()

  // Build query params
  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => ({
      ...filters,
      page: 1, // Always start from page 1 when filters change
      limit: 100,
    }),
    [filters]
  )

  // Query for initial load or when filters change
  const { data, isLoading, refetch, isRefetching } = useTelesalesTasksQuery(queryParams)

  // Update allTasks when data changes (only for page 1, which is when filters change)
  React.useEffect(() => {
    if (data?.data && page === 1) {
      // Reset when filters change or initial load
      setAllTasks(data.data)
      setHasMore(data.data.length === 100 && data.data.length < (data.total || 0))
    }
  }, [data, page])

  // Update when refetch completes (to handle refresh case)
  React.useEffect(() => {
    if (data?.data && page === 1 && !isRefetching && !isLoading) {
      // Update allTasks when refetch completes
      setAllTasks(data.data)
      setHasMore(data.data.length === 100 && data.data.length < (data.total || 0))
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
      limit: 100,
    }

    try {
      const { searchTelesalesTasks } = await import("@/features/telesales/services/telesales-task.service")
      const result = await searchTelesalesTasks(nextPageParams)

      if (result.data) {
        setAllTasks((prev) => {
          const newTasks = [...prev, ...result.data]
          setHasMore(
            result.data.length === 100 &&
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
        result.data.data.length === 100 && 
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

  return (
    <div className="h-full flex flex-col">
      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col bg-slate-50">
        <div className="p-3 space-y-3">
          {/* Advanced Search */}
          <AdvancedSearch
            filters={filters}
            onFiltersChange={handleFiltersChange}
            statuses={statuses}
            users={users}
            loading={loading}
            onRefresh={handleRefresh}
          />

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
            users={users}
            onSelectedTasksChange={setSelectedTaskIds}
            onTaskUpdated={handleTaskUpdated}
          />

          {/* Load More Button */}
          {hasMore && !loading && (
            <div className="flex justify-center py-4">
              <button
                onClick={handleLoadMore}
                className="px-4 py-2 rounded-md border border-line bg-white hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700 flex items-center gap-2"
              >
                Tải thêm
              </button>
            </div>
          )}

          {/* Loading More Indicator */}
          {loading && page > 1 && (
            <div className="flex justify-center py-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <LuLoader size={16} className="animate-spin" />
                Đang tải thêm...
              </div>
            </div>
          )}

          {/* End of list */}
          {!hasMore && allTasks.length > 0 && (
            <div className="text-center py-4 text-sm text-gray-500">
              Đã hiển thị tất cả {allTasks.length} kết quả
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
