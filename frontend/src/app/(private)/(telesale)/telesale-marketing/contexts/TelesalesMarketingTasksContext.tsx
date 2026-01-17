"use client"

import React, {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useRef,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useTelesalesMarketingTasksQuery } from "@/hooks/queries/useTelesalesMarketingTasksQuery"
import {
  type TelesalesTask,
  type SearchTelesalesTaskDto,
} from "@/features/telesales/types"
import { searchTelesalesTasksByMarketing } from "@/features/telesales/services/telesales-task.service"
import { type AdvancedSearchFilters } from "../../telesale/components/TelesaleHeaderSearch"
import { useQuery } from "@tanstack/react-query"
import { getIntegrationConfigs, type IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { INTEGRATION_CONFIGS_KEY } from "@/lib/constants/query-key"
import { formatLocalDateTime } from "@/lib/server/formatDate"
import { useFilterStorage } from "@/hooks/useFilterStorage"

interface TelesalesMarketingTasksContextValue {
  // Data
  tasks: TelesalesTask[]
  total: number
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean

  // Filters
  filters: AdvancedSearchFilters
  setFilters: (filters: AdvancedSearchFilters) => void

  // Integration Configs
  integrationConfigs: IntegrationConfig[]
  isLoadingIntegrationConfigs: boolean

  // Actions
  refresh: () => Promise<void>
  reloadData: () => Promise<void>
  loadMore: () => Promise<void>
  updateTask: (task: TelesalesTask) => void
  updateTaskOrderId: (taskId: string, orderId: string | null) => void
}

const TelesalesMarketingTasksContext = createContext<
  TelesalesMarketingTasksContextValue | undefined
>(undefined)

// Default limit constant
const DEFAULT_LIMIT = 30

// Hàm helper để lấy default filters (TimeFilter sẽ tự init với preset "today")
const getDefaultFilters = (): AdvancedSearchFilters => {
  return {
    timePreset: "today",
  }
}

export function TelesalesMarketingTasksProvider({ children }: { children: ReactNode }) {
  // Sử dụng useFilterStorage để lưu và lấy filters từ localStorage
  const { filters, limit, setFilters, setLimit } = useFilterStorage({
    storageKey: "telesales-marketing-tasks-filters",
    defaultFilters: getDefaultFilters(),
    defaultLimit: DEFAULT_LIMIT,
  })

  // Fetch integration configs (shipping only)
  const { data: integrationConfigs = [], isLoading: isLoadingIntegrationConfigs } = useQuery({
    queryKey: [INTEGRATION_CONFIGS_KEY, IntegrationType.SHIPPING],
    queryFn: () => getIntegrationConfigs({ type: IntegrationType.SHIPPING }),
    staleTime: 1000 * 60 * 5, // Cache 5 phút
  })

  const [page, setPage] = useState(1)
  const [allTasks, setAllTasks] = useState<TelesalesTask[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadingRef = useRef(false)
  const [total, setTotal] = useState(0)

  // Helper function to convert filters to DTO
  // TimeFilter là single source of truth - truyền Date objects với timezone
  const convertFiltersToDto = useCallback(
    (filters: AdvancedSearchFilters, pageNum: number = 1): SearchTelesalesTaskDto => {
      const params: SearchTelesalesTaskDto = {
        page: pageNum,
        limit: limit,
      }

      // Copy filter fields
      if (filters.phone) params.phone = filters.phone
      if (filters.customerName) params.customerName = filters.customerName
      if (filters.assignedUserId) params.assignedUserId = filters.assignedUserId
      if (filters.adsUserId) params.adsUserId = filters.adsUserId
      if (filters.sourceType) params.sourceType = filters.sourceType
      if (filters.search) params.search = filters.search
      if (filters.flowId) params.flowId = filters.flowId
      if (filters.groupId) params.groupId = filters.groupId
      if (filters.hasOrder !== undefined) params.hasOrder = filters.hasOrder
      if (filters.isPendingInteraction !== undefined)
        params.isPendingInteraction = filters.isPendingInteraction
      if (filters.isUnassigned !== undefined) params.isUnassigned = filters.isUnassigned
      if (filters.isUnassignedAdsUser !== undefined)
        params.isUnassignedAdsUser = filters.isUnassignedAdsUser
      if (filters.orderBy) params.orderBy = filters.orderBy
      if (filters.orderDirection) params.orderDirection = filters.orderDirection

      // Dates: TimeFilter truyền Date objects (local datetime)
      // Format local ISO string (không convert timezone) - backend sẽ tự convert
      if (filters.fromDate) params.fromDate = formatLocalDateTime(filters.fromDate)
      if (filters.toDate) params.toDate = formatLocalDateTime(filters.toDate)

      // Time preset
      if (filters.timePreset) params.timePreset = filters.timePreset

      // Date filter type
      if (filters.dateFilterType) params.dateFilterType = filters.dateFilterType

      // If statusIds has only one item, also set statusId for backward compatibility
      if (filters.statusIds && filters.statusIds.length > 0) {
        params.statusIds = filters.statusIds
      }

      return params
    },
    [limit],
  )

  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => convertFiltersToDto(filters, 1),
    [filters, convertFiltersToDto],
  )

  const { data, isLoading, refetch, isRefetching } = useTelesalesMarketingTasksQuery(queryParams)

  // Update allTasks when data changes (only for page 1, which is when filters change)
  useEffect(() => {
    if (data?.data && page === 1) {
      // Reset when filters change or initial load
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === limit && data.data.length < (data.total || 0))
    }
  }, [data, page, limit])

  // Update when refetch completes (to handle refresh case)
  useEffect(() => {
    if (data?.data && page === 1 && !isRefetching && !isLoading) {
      // Update allTasks when refetch completes
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === limit && data.data.length < (data.total || 0))
    }
  }, [data, page, isRefetching, isLoading, limit])

  useEffect(() => {
    setPage(1)
  }, [filters])

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingMore || loadingRef.current) return

    loadingRef.current = true
    setIsLoadingMore(true)
    const nextPage = page + 1

    const nextPageParams = convertFiltersToDto(filters, nextPage)

    try {
      const result = await searchTelesalesTasksByMarketing(nextPageParams)

      if (result.data) {
        setAllTasks((prev) => {
          // Tạo Set các task IDs đã có để tránh duplicate
          const existingTaskIds = new Set(prev.map((task) => task.id))

          // Filter ra các task mới chưa có trong danh sách hiện tại
          const uniqueNewTasks = result.data.filter((task) => !existingTaskIds.has(task.id))

          // Nếu có task mới, thêm vào danh sách
          const newTasks = uniqueNewTasks.length > 0 ? [...prev, ...uniqueNewTasks] : prev

          // Cập nhật hasMore: nếu số task mới < limit hoặc tổng số task đã đạt total
          setHasMore(uniqueNewTasks.length === limit && newTasks.length < (result.total || 0))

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
  }, [filters, page, hasMore, isLoading, isLoadingMore, convertFiltersToDto])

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
        result.data.data.length === limit && result.data.data.length < (result.data.total || 0),
      )
    }
  }, [refetch, setFilters, limit])

  const handleReloadData = useCallback(async () => {
    // Reload data from page 1 without clearing filters
    setPage(1)
    setAllTasks([])
    setHasMore(true)

    const result = await refetch()
    // Manually update allTasks after refetch completes
    if (result.data?.data) {
      setAllTasks(result.data.data)
      setTotal(result.data.total || 0)
      setHasMore(
        result.data.data.length === limit && result.data.data.length < (result.data.total || 0),
      )
    }
  }, [refetch, limit])

  const handleUpdateTask = useCallback((updatedTask: TelesalesTask) => {
    setAllTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)))
  }, [])

  const handleUpdateTaskOrderId = useCallback((taskId: string, orderId: string | null) => {
    setAllTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, orderId } : task)))
  }, [])

  const value: TelesalesMarketingTasksContextValue = useMemo(
    () => ({
      tasks: allTasks,
      total,
      hasMore,
      isLoading: isLoading || isRefetching,
      isLoadingMore,
      filters,
      setFilters,
      integrationConfigs,
      isLoadingIntegrationConfigs,
      refresh: handleRefresh,
      reloadData: handleReloadData,
      loadMore: handleLoadMore,
      updateTask: handleUpdateTask,
      updateTaskOrderId: handleUpdateTaskOrderId,
    }),
    [
      allTasks,
      total,
      hasMore,
      isLoading,
      isRefetching,
      isLoadingMore,
      filters,
      integrationConfigs,
      isLoadingIntegrationConfigs,
      handleRefresh,
      handleReloadData,
      handleLoadMore,
      handleUpdateTask,
      handleUpdateTaskOrderId,
    ],
  )

  return (
    <TelesalesMarketingTasksContext.Provider value={value}>
      {children}
    </TelesalesMarketingTasksContext.Provider>
  )
}

export function useTelesalesMarketingTasks() {
  const context = useContext(TelesalesMarketingTasksContext)
  if (context === undefined) {
    throw new Error(
      "useTelesalesMarketingTasks must be used within TelesalesMarketingTasksProvider",
    )
  }
  return context
}
