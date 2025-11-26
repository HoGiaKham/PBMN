"use client"

import React, { createContext, useContext, useCallback, useMemo, useRef, useEffect, useState, ReactNode } from "react"
import { useTelesalesTasksQuery } from "@/hooks/queries/useTelesalesTasksQuery"
import { TelesalesTask, SearchTelesalesTaskDto } from "@/features/telesales/types"
import { searchTelesalesTasks } from "@/features/telesales/services/telesales-task.service"
import { AdvancedSearchFilters } from "../components/TelesaleHeaderSearch"

interface TelesalesTasksContextValue {
  // Data
  tasks: TelesalesTask[]
  total: number
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean

  // Filters
  filters: AdvancedSearchFilters
  setFilters: (filters: AdvancedSearchFilters) => void

  // Actions
  refresh: () => Promise<void>
  loadMore: () => Promise<void>
  updateTask: (task: TelesalesTask) => void
  updateTaskOrderId: (taskId: string, orderId: string | null) => void
}

const TelesalesTasksContext = createContext<TelesalesTasksContextValue | undefined>(undefined)

// Mặc định là ngày hôm nay
const getDefaultDayRange = () => {
  const now = new Date()
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)
  return { from, to }
}

// Hàm helper để lấy default filters
const getDefaultFilters = (): AdvancedSearchFilters => {
  const { from, to } = getDefaultDayRange()
  return {
    fromDate: from,
    toDate: to,
    timePreset: "today",
  }
}

export function TelesalesTasksProvider({ children }: { children: ReactNode }) {

  const [filters, setFilters] = useState<AdvancedSearchFilters>(() => {
    return getDefaultFilters()
  })

  const [page, setPage] = useState(1)
  const [allTasks, setAllTasks] = useState<TelesalesTask[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadingRef = useRef(false)
  const [total, setTotal] = useState(0)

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
  useEffect(() => {
    if (data?.data && page === 1) {
      // Reset when filters change or initial load
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === 20 && data.data.length < (data.total || 0))
    }
  }, [data, page])

  // Update when refetch completes (to handle refresh case)
  useEffect(() => {
    if (data?.data && page === 1 && !isRefetching && !isLoading) {
      // Update allTasks when refetch completes
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === 20 && data.data.length < (data.total || 0))
    }
  }, [data, page, isRefetching, isLoading])

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [filters])

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingMore || loadingRef.current) return

    loadingRef.current = true
    setIsLoadingMore(true)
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

        setTotal(result.total || 0)
        setPage(nextPage)
      } else {
        setHasMore(false)
      }
    } catch (error) {
      console.error("Failed to load more tasks:", error)
    } finally {
      setIsLoadingMore(false)
      setTimeout(() => {
        loadingRef.current = false
      }, 300)
    }
  }, [filters, page, hasMore, isLoading, isLoadingMore])

  const handleRefresh = useCallback(async () => {
    // Reset filters về mặc định (giống như xóa bộ lọc)
    setFilters(getDefaultFilters())
    setPage(1)
    setAllTasks([])
    setHasMore(true)
    
    const result = await refetch()
    // Manually update allTasks after refetch completes
    if (result.data?.data) {
      setAllTasks(result.data.data)
      setTotal(result.data.total || 0)
      setHasMore(
        result.data.data.length === 20 &&
        result.data.data.length < (result.data.total || 0)
      )
    }
  }, [refetch])

  const handleUpdateTask = useCallback((updatedTask: TelesalesTask) => {
    setAllTasks((prev) =>
      prev.map((task) => (task.id === updatedTask.id ? updatedTask : task))
    )
  }, [])

  const handleUpdateTaskOrderId = useCallback((taskId: string, orderId: string | null) => {
    setAllTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, orderId } : task))
    )
  }, [])

  const value: TelesalesTasksContextValue = useMemo(
    () => ({
      tasks: allTasks,
      total,
      hasMore,
      isLoading: isLoading || isRefetching,
      isLoadingMore,
      filters,
      setFilters,
      refresh: handleRefresh,
      loadMore: handleLoadMore,
      updateTask: handleUpdateTask,
      updateTaskOrderId: handleUpdateTaskOrderId,
    }),
    [allTasks, total, hasMore, isLoading, isRefetching, isLoadingMore, filters, handleRefresh, handleLoadMore, handleUpdateTask, handleUpdateTaskOrderId]
  )

  return (
    <TelesalesTasksContext.Provider value={value}>
      {children}
    </TelesalesTasksContext.Provider>
  )
}

export function useTelesalesTasks() {
  const context = useContext(TelesalesTasksContext)
  if (context === undefined) {
    throw new Error("useTelesalesTasks must be used within TelesalesTasksProvider")
  }
  return context
}

