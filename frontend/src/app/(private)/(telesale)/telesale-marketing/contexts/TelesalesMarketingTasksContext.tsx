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
import { useTelesalesMarketingTasksQuery } from "@/features/telesales/queries"
import {
  type TelesalesTask,
  type SearchTelesalesTaskDto,
} from "@/features/telesales/types"
import { searchTelesalesTasksByMarketing } from "@/features/telesales/services/telesales-task.service"
import { useQuery } from "@tanstack/react-query"
import { getIntegrationConfigs, type IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { INTEGRATION_CONFIGS_KEY } from "@/lib/constants/query-key"
import { FILTER_STORAGE_KEYS, useFilterStorage } from "@/hooks/useFilterStorage"
import { formatLocalDateTime, startOfDay, startOfNextDay } from "@/lib/server/formatDate"

interface TelesalesMarketingTasksContextValue {
  // Data
  tasks: TelesalesTask[]
  total: number
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean

  // Filters
  filters: SearchTelesalesTaskDto
  setFilters: (filters: SearchTelesalesTaskDto) => void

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

// Hàm helper để lấy default filters (page, limit nằm trong filters)
const getDefaultFilters = (): SearchTelesalesTaskDto => {
  return {
    page: 1,
    limit: 30,
    timePreset: "today",
    fromDate: formatLocalDateTime(startOfDay(new Date())),
    toDate: formatLocalDateTime(startOfNextDay(new Date())),
  }
}

export function TelesalesMarketingTasksProvider({ children }: { children: ReactNode }) {
  // Quản lý toàn bộ query params (filters gồm page, limit bên trong)
  const {
    filters,
    setFilters: setFiltersStorage,
    updateFilters,
    resetFilters,
  } = useFilterStorage<SearchTelesalesTaskDto>({
    storageKey: FILTER_STORAGE_KEYS.TELESALES_MARKETING_TASKS,
    defaultFilters: getDefaultFilters(),
    overrideFilters: {
      page: 1,
      limit: 30,
    },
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

  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => ({
      ...filters,
      page: filters.page ?? 1,
      limit: filters.limit ?? 30,
    }),
    [filters],
  )

  console.log(queryParams)
  
  const { data, isLoading, isRefetching } = useTelesalesMarketingTasksQuery(queryParams)

  useEffect(() => {
    const page = filters.page ?? 1
    const limit = filters.limit ?? 30
    if (data?.data && page === 1 && !isLoading) {
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === limit && data.data.length < (data.total || 0))
    }
  }, [data, filters.page, filters.limit, isLoading])

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingMore || loadingRef.current) return

    const page = filters.page ?? 1
    const limit = filters.limit ?? 30
    loadingRef.current = true
    setIsLoadingMore(true)
    const nextPage = page + 1

    try {
      const result = await searchTelesalesTasksByMarketing({
        ...filters,
        page: nextPage,
        limit,
      })

      if (result.data) {
        setAllTasks((prev) => {
          const existingTaskIds = new Set(prev.map((task) => task.id))
          const uniqueNewTasks = result.data.filter((task) => !existingTaskIds.has(task.id))
          const newTasks = uniqueNewTasks.length > 0 ? [...prev, ...uniqueNewTasks] : prev
          setHasMore(uniqueNewTasks.length === limit && newTasks.length < (result.total || 0))
          return newTasks
        })

        setTotal(result.total || 0)
        updateFilters({ page: nextPage })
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
  }, [filters, hasMore, isLoading, isLoadingMore, updateFilters])

  const handleRefresh = useCallback(async () => {
    resetFilters()
    setAllTasks([])
    setHasMore(true)

    const def = getDefaultFilters()
    const result = await searchTelesalesTasksByMarketing(def)
    if (result.data) {
      setAllTasks(result.data)
      setTotal(result.total || 0)
      setHasMore(
        (result.data?.length ?? 0) === def.limit &&
          (result.data?.length ?? 0) < (result.total || 0),
      )
    }
  }, [resetFilters])

  const handleReloadData = useCallback(async () => {
    const limit = filters.limit ?? 30
    setAllTasks([])
    setHasMore(true)

    const result = await searchTelesalesTasksByMarketing({ ...filters, page: 1, limit })
    if (result.data) {
      setAllTasks(result.data)
      setTotal(result.total || 0)
      setHasMore(
        (result.data?.length ?? 0) === limit &&
          (result.data?.length ?? 0) < (result.total || 0),
      )
      updateFilters({ page: 1 })
    }
  }, [filters, updateFilters])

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
      setFilters: (newFilters: SearchTelesalesTaskDto) => {
        setFiltersStorage({
          ...newFilters,
          page: 1,
          limit: newFilters.limit ?? filters.limit ?? 30,
        })
      },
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
      setFiltersStorage,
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
