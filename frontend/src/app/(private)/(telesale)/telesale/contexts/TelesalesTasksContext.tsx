"use client"

import { getIntegrationConfigs, type IntegrationConfig } from "@/features/integration-config"
import { searchTelesalesTasks } from "@/features/telesales/services/telesales-task.service"
import {
  type SearchTelesalesTaskDto,
  type TelesalesTask,
} from "@/features/telesales/types"
import { useTelesalesTasksQuery } from "@/features/telesales/queries"
import { INTEGRATION_CONFIGS_KEY } from "@/lib/constants/query-key"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { useQuery } from "@tanstack/react-query"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { FILTER_STORAGE_KEYS, useFilterStorage } from "../../../../../hooks/useFilterStorage"
import { formatLocalDateTime, queryClientParams, startOfDay, startOfNextDay } from "@/lib/server"

interface TelesalesTasksContextValue {
  // Data
  tasks: TelesalesTask[]
  total: number
  hasMore: boolean
  isLoading: boolean
  isLoadingMore: boolean

  // Filters
  filters: SearchTelesalesTaskDto
  setFilters: (filters: SearchTelesalesTaskDto) => void
  updateFilter: (newPart: Partial<SearchTelesalesTaskDto>) => void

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

export function TelesalesTasksProvider({ children }: { children: ReactNode }) {
  // Quản lý toàn bộ query params (filters gồm page, limit bên trong)
  const {
    filters,
    setFilters: setFiltersStorage,
    updateFilters,
    resetFilters,
  } = useFilterStorage<SearchTelesalesTaskDto>({
    storageKey: FILTER_STORAGE_KEYS.TELESALES_TASKS,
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
    select: (data) => data.filter((config) => config.isActive),
    ...queryClientParams,
    staleTime: 1000 * 60 * 5,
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

  const { data, isLoading, isRefetching } = useTelesalesTasksQuery(queryParams)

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
      const result = await searchTelesalesTasks({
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
    const result = await searchTelesalesTasks(def)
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

    const result = await searchTelesalesTasks({ ...filters, page: 1, limit })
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

  const updateFilter = useCallback(
    (partial: Partial<SearchTelesalesTaskDto>) => updateFilters({ ...partial, page: 1 }),
    [updateFilters],
  )

  const value: TelesalesTasksContextValue = useMemo(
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
      setFiltersStorage,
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
