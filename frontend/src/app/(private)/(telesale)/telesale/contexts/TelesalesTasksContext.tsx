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
import { useTelesalesTasksQuery } from "@/hooks/queries/useTelesalesTasksQuery"
import {
  type TelesalesTask,
  type SearchTelesalesTaskDto,
} from "@/features/telesales/types"
import { searchTelesalesTasks } from "@/features/telesales/services/telesales-task.service"
import { type AdvancedSearchFilters } from "../components/TelesaleHeaderSearch"
import { useQuery } from "@tanstack/react-query"
import { getIntegrationConfigs, type IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { INTEGRATION_CONFIGS_KEY } from "@/lib/constants/query-key"
import { formatLocalDateTime } from "@/lib/server/formatDate"
import { useFilterStorage, FILTER_STORAGE_KEYS } from "../../../../../hooks/useFilterStorage"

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
  updateFilter: (newPart: Partial<AdvancedSearchFilters>) => void

  // Integration Configs
  integrationConfigs: IntegrationConfig[]
  isLoadingIntegrationConfigs: boolean

  // Actions
  refresh: () => Promise<void>
  reloadData: () => Promise<void> // Reload data from page 1 without clearing filters
  loadMore: () => Promise<void>
  updateTask: (task: TelesalesTask) => void
  updateTaskOrderId: (taskId: string, orderId: string | null) => void
}

const TelesalesTasksContext = createContext<TelesalesTasksContextValue | undefined>(undefined)

// Hàm helper để lấy default filters (TimeFilter sẽ tự init với preset "today")
const getDefaultFilters = (): AdvancedSearchFilters & { page: number; limit: number } => {
  return {
    page: 1,
    limit: 30,
    timePreset: "today",
  }
}

export function TelesalesTasksProvider({ children }: { children: ReactNode }) {
  // Quản lý toàn bộ query params (filters, page, limit)
  const {
    filters,
    page,
    limit,
    updateFilter,
    setFilters: setFiltersInternal,
    setPage,
    resetFilters,
  } = useFilterStorage<AdvancedSearchFilters & { page: number; limit: number }>({
    storageKey: FILTER_STORAGE_KEYS.TELESALES_TASKS,
    defaultFilters: getDefaultFilters(),
    dateFields: ["fromDate", "toDate"], // Tự động serialize/deserialize Date fields
  })

  // Fetch integration configs (shipping only)
  const { data: integrationConfigs = [], isLoading: isLoadingIntegrationConfigs } = useQuery({
    queryKey: [INTEGRATION_CONFIGS_KEY, IntegrationType.SHIPPING],
    queryFn: () => getIntegrationConfigs({ type: IntegrationType.SHIPPING }),
    staleTime: 1000 * 60 * 5, // Cache 5 phút
  })

  const [allTasks, setAllTasks] = useState<TelesalesTask[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const loadingRef = useRef(false)
  const [total, setTotal] = useState(0)

  const convertFiltersToDto = useCallback(
    (filters: AdvancedSearchFilters, pageNum: number, limitNum: number): SearchTelesalesTaskDto => {
      const params: SearchTelesalesTaskDto = {
        page: pageNum,
        limit: limitNum,
      }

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
      if (filters.orderBy) params.orderBy = filters.orderBy
      if (filters.orderDirection) params.orderDirection = filters.orderDirection

      if (filters.fromDate instanceof Date) {
        params.fromDate = formatLocalDateTime(filters.fromDate)
      }
      if (filters.toDate instanceof Date) {
        params.toDate = formatLocalDateTime(filters.toDate)
      }

      if (filters.timePreset) params.timePreset = filters.timePreset
      if (filters.dateFilterType) params.dateFilterType = filters.dateFilterType

      if (filters.statusIds && filters.statusIds.length > 0) {
        params.statusIds = filters.statusIds
      }

      return params
    },
    [],
  )

  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => convertFiltersToDto(filters, page, limit),
    [filters, convertFiltersToDto],
  )

  const { data, isLoading, refetch, isRefetching } = useTelesalesTasksQuery(queryParams)

  useEffect(() => {
    if (data?.data && page === 1 && !isLoading) {
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === limit && data.data.length < (data.total || 0))
    }
  }, [data, page, limit, isLoading])


  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingMore || loadingRef.current) return

    loadingRef.current = true
    setIsLoadingMore(true)
    const nextPage = page + 1

    // Fetch next page
    const nextPageParams = convertFiltersToDto(filters, nextPage, limit)

    try {
      const result = await searchTelesalesTasks(nextPageParams)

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
  }, [filters, page, limit, hasMore, isLoading, isLoadingMore, convertFiltersToDto])

  const handleRefresh = useCallback(async () => {
    // Reset filters về mặc định (giống như xóa bộ lọc)
    resetFilters()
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
  }, [refetch, resetFilters, limit])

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
  }, [refetch, setPage, limit])

  const handleUpdateTask = useCallback((updatedTask: TelesalesTask) => {
    setAllTasks((prev) => prev.map((task) => (task.id === updatedTask.id ? updatedTask : task)))
  }, [])

  const handleUpdateTaskOrderId = useCallback((taskId: string, orderId: string | null) => {
    setAllTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, orderId } : task)))
  }, [])

  const value: TelesalesTasksContextValue = useMemo(
    () => ({
      tasks: allTasks,
      total,
      hasMore,
      isLoading: isLoading || isRefetching,
      isLoadingMore,
      filters,
      setFilters: (newFilters: AdvancedSearchFilters) => {
        // Set filters với page và limit mặc định
        setFiltersInternal({ ...newFilters, page: 1, limit } as AdvancedSearchFilters & { page: number; limit: number })
      },
      updateFilter,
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
      limit,
      setFiltersInternal,
      updateFilter,
      integrationConfigs,
      isLoadingIntegrationConfigs,
      handleRefresh,
      handleReloadData,
      handleLoadMore,
      handleUpdateTask,
      handleUpdateTaskOrderId,
    ],
  )

  return <TelesalesTasksContext.Provider value={value}>{children}</TelesalesTasksContext.Provider>
}

export function useTelesalesTasks() {
  const context = useContext(TelesalesTasksContext)
  if (context === undefined) {
    throw new Error("useTelesalesTasks must be used within TelesalesTasksProvider")
  }
  return context
}
