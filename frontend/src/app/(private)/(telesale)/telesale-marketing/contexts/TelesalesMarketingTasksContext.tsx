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
import { useSearchParams, useRouter } from "next/navigation"
import { useTelesalesMarketingTasksQuery } from "@/hooks/queries/useTelesalesMarketingTasksQuery"
import {
  type TelesalesTask,
  type SearchTelesalesTaskDto,
  TelesalesTaskOrderBy,
  TelesalesTaskOrderDirection,
} from "@/features/telesales/types"
import { searchTelesalesTasksByMarketing } from "@/features/telesales/services/telesales-task.service"
import { type AdvancedSearchFilters } from "../../telesale/components/TelesaleHeaderSearch"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import { useQuery } from "@tanstack/react-query"
import { getIntegrationConfigs, type IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { INTEGRATION_CONFIGS_KEY } from "@/lib/constants/query-key"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"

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

const TelesalesMarketingTasksContext = createContext<TelesalesMarketingTasksContextValue | undefined>(undefined)

// Helper functions (same as TelesalesTasksContext)
function getDefaultFilters(): AdvancedSearchFilters {
  // Mặc định là hôm nay
  const today = new Date()
  const fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0)
  const toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59, 999)

  return {
    phone: "",
    customerName: "",
    assignedUserId: undefined,
    adsUserId: undefined,
    sourceType: undefined,
    search: "",
    flowId: undefined,
    groupId: undefined,
    statusIds: [],
    hasOrder: undefined,
    isPendingInteraction: undefined,
    isUnassignedAdsUser: undefined,
    fromDate: fromDate,
    toDate: toDate,
    timePreset: "today",
    orderBy: TelesalesTaskOrderBy.CREATED_AT,
    orderDirection: TelesalesTaskOrderDirection.DESC,
  }
}

function parseFiltersFromURL(searchParams: URLSearchParams): Partial<AdvancedSearchFilters> {
  const filters: Partial<AdvancedSearchFilters> = {}

  const phone = searchParams.get("phone")
  if (phone) filters.phone = phone

  const customerName = searchParams.get("customerName")
  if (customerName) filters.customerName = customerName

  const assignedUserId = searchParams.get("assignedUserId")
  if (assignedUserId) filters.assignedUserId = assignedUserId

  const adsUserId = searchParams.get("adsUserId")
  if (adsUserId) filters.adsUserId = adsUserId

  const sourceType = searchParams.get("sourceType")
  if (sourceType) filters.sourceType = sourceType as TelesalesTaskSourceType

  const search = searchParams.get("search")
  if (search) filters.search = search

  const flowId = searchParams.get("flowId")
  if (flowId) filters.flowId = flowId

  const groupId = searchParams.get("groupId")
  if (groupId) filters.groupId = groupId

  const statusIds = searchParams.get("statusIds")
  if (statusIds) {
    try {
      filters.statusIds = JSON.parse(statusIds)
    } catch {
      filters.statusIds = []
    }
  }

  const hasOrder = searchParams.get("hasOrder")
  if (hasOrder !== null) {
    filters.hasOrder = hasOrder === "true"
  }

  const isPendingInteraction = searchParams.get("isPendingInteraction")
  if (isPendingInteraction !== null) {
    filters.isPendingInteraction = isPendingInteraction === "true"
  }

  const isUnassignedAdsUser = searchParams.get("isUnassignedAdsUser")
  if (isUnassignedAdsUser !== null) {
    filters.isUnassignedAdsUser = isUnassignedAdsUser === "true"
  }

  const fromDate = searchParams.get("fromDate")
  if (fromDate) {
    try {
      filters.fromDate = new Date(fromDate)
    } catch {
      // Ignore invalid date
    }
  }

  const toDate = searchParams.get("toDate")
  if (toDate) {
    try {
      filters.toDate = new Date(toDate)
    } catch {
      // Ignore invalid date
    }
  }

  const timePreset = searchParams.get("timePreset")
  if (timePreset) {
    filters.timePreset = timePreset as TimePreset
  }

  const orderBy = searchParams.get("orderBy")
  if (orderBy) {
    filters.orderBy = orderBy as TelesalesTaskOrderBy
  }

  const orderDirection = searchParams.get("orderDirection")
  if (orderDirection) {
    filters.orderDirection = orderDirection as TelesalesTaskOrderDirection
  }

  return filters
}

function syncFiltersToURL(
  filters: AdvancedSearchFilters,
  router: ReturnType<typeof useRouter>,
  searchParams: URLSearchParams,
) {
  const params = new URLSearchParams(searchParams.toString())

  // Clear all filter params first
  const filterKeys = [
    "phone",
    "customerName",
    "assignedUserId",
    "adsUserId",
    "sourceType",
    "search",
    "flowId",
    "groupId",
    "statusIds",
    "hasOrder",
    "isPendingInteraction",
    "isUnassignedAdsUser",
    "fromDate",
    "toDate",
    "timePreset",
    "orderBy",
    "orderDirection",
  ]
  filterKeys.forEach((key) => params.delete(key))

  // Set new filter params
  if (filters.phone) params.set("phone", filters.phone)
  if (filters.customerName) params.set("customerName", filters.customerName)
  if (filters.assignedUserId) params.set("assignedUserId", filters.assignedUserId)
  if (filters.adsUserId) params.set("adsUserId", filters.adsUserId)
  if (filters.sourceType) params.set("sourceType", filters.sourceType)
  if (filters.search) params.set("search", filters.search)
  if (filters.flowId) params.set("flowId", filters.flowId)
  if (filters.groupId) params.set("groupId", filters.groupId)
  if (filters.statusIds && filters.statusIds.length > 0) params.set("statusIds", JSON.stringify(filters.statusIds))
  if (filters.hasOrder !== undefined) params.set("hasOrder", String(filters.hasOrder))
  if (filters.isPendingInteraction !== undefined) params.set("isPendingInteraction", String(filters.isPendingInteraction))
  if (filters.isUnassignedAdsUser !== undefined) params.set("isUnassignedAdsUser", String(filters.isUnassignedAdsUser))
  if (filters.fromDate) params.set("fromDate", filters.fromDate.toISOString())
  if (filters.toDate) params.set("toDate", filters.toDate.toISOString())
  if (filters.timePreset) params.set("timePreset", filters.timePreset)
  if (filters.orderBy) params.set("orderBy", filters.orderBy)
  if (filters.orderDirection) params.set("orderDirection", filters.orderDirection)

  const newParamsString = params.toString()
  if (newParamsString !== searchParams.toString()) {
    router.push(`?${newParamsString}`, { scroll: false })
  }
}

export function TelesalesMarketingTasksProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams()
  const router = useRouter()

  // Initialize filters from URL or default
  const [filters, setFilters] = useState<AdvancedSearchFilters>(() => {
    const urlFilters = parseFiltersFromURL(searchParams)
    if (Object.keys(urlFilters).length > 0) {
      return {
        ...getDefaultFilters(),
        ...urlFilters,
      }
    }
    return getDefaultFilters()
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

  // Sync filters to URL when they change
  const prevFiltersRef = useRef<AdvancedSearchFilters>(filters)

  useEffect(() => {
    const prevFilters = prevFiltersRef.current
    const filtersChanged = JSON.stringify(prevFilters) !== JSON.stringify(filters)

    if (filtersChanged) {
      prevFiltersRef.current = filters
      syncFiltersToURL(filters, router, searchParams)
    }
  }, [filters, router, searchParams])

  const convertFiltersToDto = useCallback(
    (filters: AdvancedSearchFilters, pageNum: number = 1): SearchTelesalesTaskDto => {
      const formatDate = (date: Date): string => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, "0")
        const day = String(date.getDate()).padStart(2, "0")
        return `${year}-${month}-${day}`
      }
      const params: SearchTelesalesTaskDto = {
        page: pageNum,
        limit: 30,
        // Luôn set mặc định orderBy và orderDirection
        orderBy: filters.orderBy || TelesalesTaskOrderBy.CREATED_AT,
        orderDirection: filters.orderDirection || TelesalesTaskOrderDirection.DESC,
      }

      if (filters.phone)
        params.phone = filters.phone
      if (filters.customerName)
        params.customerName = filters.customerName
      if (filters.assignedUserId)
        params.assignedUserId = filters.assignedUserId
      if (filters.adsUserId)
        params.adsUserId = filters.adsUserId
      if (filters.sourceType)
        params.sourceType = filters.sourceType
      if (filters.search)
        params.search = filters.search
      if (filters.flowId)
        params.flowId = filters.flowId
      if (filters.groupId)
        params.groupId = filters.groupId
      if (filters.hasOrder !== undefined)
        params.hasOrder = filters.hasOrder
      if (filters.isPendingInteraction !== undefined)
        params.isPendingInteraction = filters.isPendingInteraction
      if (filters.isUnassigned !== undefined)
        params.isUnassigned = filters.isUnassigned
      if (filters.isUnassignedAdsUser !== undefined)
        params.isUnassignedAdsUser = filters.isUnassignedAdsUser
      if (filters.fromDate)
        params.fromDate = formatDate(filters.fromDate)
      if (filters.toDate)
        params.toDate = formatDate(filters.toDate)

      if (filters.timePreset)
        params.timePreset = filters.timePreset

      if (filters.statusIds && filters.statusIds.length > 0) {
        params.statusIds = filters.statusIds
        if (filters.statusIds.length === 1) {
          params.statusId = filters.statusIds[0]
        }
      }

      return params
    },
    [],
  )

  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => convertFiltersToDto(filters, 1),
    [filters, convertFiltersToDto],
  )

  const { data, isLoading, refetch, isRefetching } = useTelesalesMarketingTasksQuery(queryParams)

  useEffect(() => {
    if (data?.data && page === 1) {
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === 30 && data.data.length < (data.total || 0))
    }
  }, [data, page])

  useEffect(() => {
    if (data?.data && page === 1 && !isRefetching && !isLoading) {
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === 30 && data.data.length < (data.total || 0))
    }
  }, [data, page, isRefetching, isLoading])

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
          const existingTaskIds = new Set(prev.map((task) => task.id))
          const uniqueNewTasks = result.data.filter((task) => !existingTaskIds.has(task.id))
          const newTasks = uniqueNewTasks.length > 0 ? [...prev, ...uniqueNewTasks] : prev
          setHasMore(uniqueNewTasks.length === 30 && newTasks.length < (result.total || 0))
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
    setFilters(getDefaultFilters())
    setPage(1)
    setAllTasks([])
    setHasMore(true)

    const result = await refetch()
    if (result.data?.data) {
      setAllTasks(result.data.data)
      setTotal(result.data.total || 0)
      setHasMore(
        result.data.data.length === 30 && result.data.data.length < (result.data.total || 0),
      )
    }
  }, [refetch])

  const handleReloadData = useCallback(async () => {
    setPage(1)
    setAllTasks([])
    setHasMore(true)

    const result = await refetch()
    if (result.data?.data) {
      setAllTasks(result.data.data)
      setTotal(result.data.total || 0)
      setHasMore(
        result.data.data.length === 30 && result.data.data.length < (result.data.total || 0),
      )
    }
  }, [refetch])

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
    throw new Error("useTelesalesMarketingTasks must be used within TelesalesMarketingTasksProvider")
  }
  return context
}

