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
import { useTelesalesTasksQuery } from "@/hooks/queries/useTelesalesTasksQuery"
import {
  type TelesalesTask,
  type SearchTelesalesTaskDto,
  TelesalesTaskOrderBy,
  TelesalesTaskOrderDirection,
} from "@/features/telesales/types"
import { searchTelesalesTasks } from "@/features/telesales/services/telesales-task.service"
import { type AdvancedSearchFilters } from "../components/TelesaleHeaderSearch"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import { useQuery } from "@tanstack/react-query"
import { getIntegrationConfigs, type IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { INTEGRATION_CONFIGS_KEY } from "@/lib/constants/query-key"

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

// Helper để parse filters từ URL params
const parseFiltersFromURL = (searchParams: URLSearchParams): AdvancedSearchFilters => {
  const filters: AdvancedSearchFilters = {}

  // Parse các field đơn giản
  if (searchParams.get("phone")) filters.phone = searchParams.get("phone")!
  if (searchParams.get("customerName")) filters.customerName = searchParams.get("customerName")!
  if (searchParams.get("assignedUserId"))
    filters.assignedUserId = searchParams.get("assignedUserId")!
  if (searchParams.get("adsUserId")) filters.adsUserId = searchParams.get("adsUserId")!
  if (searchParams.get("flowId")) filters.flowId = searchParams.get("flowId")!
  if (searchParams.get("groupId")) filters.groupId = searchParams.get("groupId")!
  if (searchParams.get("sourceType")) filters.sourceType = searchParams.get("sourceType") as any
  if (searchParams.get("search")) filters.search = searchParams.get("search")!

  // Parse statusIds
  const statusIds = searchParams.get("statusIds")
  if (statusIds) {
    try {
      filters.statusIds = JSON.parse(statusIds)
    } catch {
      filters.statusIds = statusIds.split(",")
    }
  }

  // Parse boolean fields
  const hasOrder = searchParams.get("hasOrder")
  if (hasOrder === "true") filters.hasOrder = true
  else if (hasOrder === "false") filters.hasOrder = false

  const isPendingInteraction = searchParams.get("isPendingInteraction")
  if (isPendingInteraction === "true") filters.isPendingInteraction = true
  else if (isPendingInteraction === "false") filters.isPendingInteraction = false

  // Parse dates - format YYYY-MM-DD từ URL
  const fromDateStr = searchParams.get("fromDate")
  if (fromDateStr) {
    // Parse YYYY-MM-DD format và tạo Date với giờ 00:00:00
    const [year, month, day] = fromDateStr.split("-").map(Number)
    if (year && month && day) {
      filters.fromDate = new Date(year, month - 1, day, 0, 0, 0, 0)
    }
  }

  const toDateStr = searchParams.get("toDate")
  if (toDateStr) {
    // Parse YYYY-MM-DD format và tạo Date với giờ 23:59:59
    const [year, month, day] = toDateStr.split("-").map(Number)
    if (year && month && day) {
      filters.toDate = new Date(year, month - 1, day, 23, 59, 59, 999)
    }
  }

  // Parse timePreset
  const timePreset = searchParams.get("timePreset")
  if (timePreset) filters.timePreset = timePreset as TimePreset

  // Parse orderBy
  const orderBy = searchParams.get("orderBy")
  if (orderBy && Object.values(TelesalesTaskOrderBy).includes(orderBy as TelesalesTaskOrderBy)) {
    filters.orderBy = orderBy as TelesalesTaskOrderBy
  }

  // Parse orderDirection
  const orderDirection = searchParams.get("orderDirection")
  if (
    orderDirection &&
    Object.values(TelesalesTaskOrderDirection).includes(
      orderDirection as TelesalesTaskOrderDirection,
    )
  ) {
    filters.orderDirection = orderDirection as TelesalesTaskOrderDirection
  }

  return filters
}

// Helper để format date thành YYYY-MM-DD (chỉ ngày, không có giờ)
const formatDateForURL = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

// Helper để sync filters lên URL
const syncFiltersToURL = (
  filters: AdvancedSearchFilters,
  router: ReturnType<typeof useRouter>,
  searchParams: URLSearchParams,
) => {
  const params = new URLSearchParams(searchParams.toString())

  // Clear all filter params first
  const filterKeys = [
    "phone",
    "customerName",
    "assignedUserId",
    "adsUserId",
    "flowId",
    "groupId",
    "sourceType",
    "search",
    "statusIds",
    "hasOrder",
    "isPendingInteraction",
    "fromDate",
    "toDate",
    "timePreset",
    "orderBy",
    "orderDirection",
  ]
  filterKeys.forEach((key) => params.delete(key))

  // Set new params
  if (filters.phone) params.set("phone", filters.phone)
  if (filters.customerName) params.set("customerName", filters.customerName)
  if (filters.assignedUserId) params.set("assignedUserId", filters.assignedUserId)
  if (filters.adsUserId) params.set("adsUserId", filters.adsUserId)
  if (filters.flowId) params.set("flowId", filters.flowId)
  if (filters.groupId) params.set("groupId", filters.groupId)
  if (filters.sourceType) params.set("sourceType", filters.sourceType)
  if (filters.search) params.set("search", filters.search)
  if (filters.statusIds && filters.statusIds.length > 0)
    params.set("statusIds", JSON.stringify(filters.statusIds))
  if (filters.hasOrder !== undefined) params.set("hasOrder", String(filters.hasOrder))
  if (filters.isPendingInteraction !== undefined)
    params.set("isPendingInteraction", String(filters.isPendingInteraction))
  // Format date thành YYYY-MM-DD (chỉ ngày, không có giờ)
  if (filters.fromDate) params.set("fromDate", formatDateForURL(filters.fromDate))
  if (filters.toDate) params.set("toDate", formatDateForURL(filters.toDate))
  if (filters.timePreset) params.set("timePreset", filters.timePreset)
  if (filters.orderBy) params.set("orderBy", filters.orderBy)
  if (filters.orderDirection) params.set("orderDirection", filters.orderDirection)

  // Chỉ push URL nếu params thực sự thay đổi
  const newParamsString = params.toString()
  const currentParamsString = searchParams.toString()

  if (newParamsString !== currentParamsString) {
    router.push(`?${newParamsString}`, { scroll: false })
  }
}

export function TelesalesTasksProvider({ children }: { children: ReactNode }) {
  const searchParams = useSearchParams()
  const router = useRouter()

  // Initialize filters from URL or default
  const [filters, setFilters] = useState<AdvancedSearchFilters>(() => {
    const urlFilters = parseFiltersFromURL(searchParams)
    // Nếu có filters từ URL, merge với default (ưu tiên URL)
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

  // Sync filters to URL when they change (chỉ khi filters thực sự thay đổi)
  // Sử dụng useRef để track filters trước đó và chỉ sync khi có thay đổi thực sự
  const prevFiltersRef = useRef<AdvancedSearchFilters>(filters)

  useEffect(() => {
    // So sánh filters hiện tại với filters trước đó
    const prevFilters = prevFiltersRef.current
    const filtersChanged = JSON.stringify(prevFilters) !== JSON.stringify(filters)

    if (filtersChanged) {
      // Cập nhật ref trước khi sync để tránh loop
      prevFiltersRef.current = filters
      syncFiltersToURL(filters, router, searchParams)
    }
  }, [filters, router, searchParams])

  // Helper function to convert filters to DTO
  const convertFiltersToDto = useCallback(
    (filters: AdvancedSearchFilters, pageNum: number = 1): SearchTelesalesTaskDto => {
      // Helper để format date thành YYYY-MM-DD (chỉ ngày, không có giờ)
      const formatDate = (date: Date): string => {
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, "0")
        const day = String(date.getDate()).padStart(2, "0")
        return `${year}-${month}-${day}`
      }
      const params: SearchTelesalesTaskDto = {
        page: pageNum,
        limit: 30,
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
      if (filters.orderBy) params.orderBy = filters.orderBy
      if (filters.orderDirection) params.orderDirection = filters.orderDirection

      // Dates - convert Date to YYYY-MM-DD format (chỉ ngày, không có giờ)
      if (filters.fromDate) params.fromDate = formatDate(filters.fromDate)
      if (filters.toDate) params.toDate = formatDate(filters.toDate)

      // Time preset
      if (filters.timePreset) params.timePreset = filters.timePreset

      // Date filter type
      if (filters.dateFilterType) params.dateFilterType = filters.dateFilterType

      // If statusIds has only one item, also set statusId for backward compatibility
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

  // Build query params - convert statusIds to statusId if only one selected (for backward compatibility)
  const queryParams: SearchTelesalesTaskDto = useMemo(
    () => convertFiltersToDto(filters, 1),
    [filters, convertFiltersToDto],
  )

  // Query for initial load or when filters change
  const { data, isLoading, refetch, isRefetching } = useTelesalesTasksQuery(queryParams)

  // Update allTasks when data changes (only for page 1, which is when filters change)
  useEffect(() => {
    if (data?.data && page === 1) {
      // Reset when filters change or initial load
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === 30 && data.data.length < (data.total || 0))
    }
  }, [data, page])

  // Update when refetch completes (to handle refresh case)
  useEffect(() => {
    if (data?.data && page === 1 && !isRefetching && !isLoading) {
      // Update allTasks when refetch completes
      setAllTasks(data.data)
      setTotal(data.total || 0)
      setHasMore(data.data.length === 30 && data.data.length < (data.total || 0))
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
    const nextPageParams = convertFiltersToDto(filters, nextPage)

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
        result.data.data.length === 30 && result.data.data.length < (result.data.total || 0),
      )
    }
  }, [refetch])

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

  const value: TelesalesTasksContextValue = useMemo(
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

  return <TelesalesTasksContext.Provider value={value}>{children}</TelesalesTasksContext.Provider>
}

export function useTelesalesTasks() {
  const context = useContext(TelesalesTasksContext)
  if (context === undefined) {
    throw new Error("useTelesalesTasks must be used within TelesalesTasksProvider")
  }
  return context
}
