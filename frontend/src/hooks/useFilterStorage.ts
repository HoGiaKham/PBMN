"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { formatLocalDateTime, parseLocalDateTime } from "@/lib/server/formatDate"

interface StoredData {
  filters: any
}

interface UseFilterStorageOptions<T extends Record<string, any>> {
  storageKey: string
  defaultFilters: T
  dateFields?: (keyof Omit<T, "page" | "limit">)[]
  serialize?: (filters: Omit<T, "page" | "limit">) => any
  deserialize?: (stored: any) => Omit<T, "page" | "limit">
}

interface UseFilterStorageReturn<T extends Record<string, any>> {
  filters: Omit<T, "page" | "limit">
  page: number
  limit: number
  queryParams: T
  setFilters: (filters: T) => void
  updateFilter: (newPart: Partial<Omit<T, "page" | "limit">>) => void
  setPage: (page: number) => void
  setLimit: (limit: number) => void
  resetFilters: () => void
}

function excludePageAndLimit<T extends Record<string, any>>(filters: T): Omit<T, "page" | "limit"> {
  const { page, limit, ...rest } = filters
  return rest as Omit<T, "page" | "limit">
}

function extractPageAndLimit<T extends Record<string, any>>(
  filters: T,
  defaultPage: number,
  defaultLimit: number
): { page: number; limit: number } {
  return {
    page: (filters.page as number | undefined) ?? defaultPage,
    limit: (filters.limit as number | undefined) ?? defaultLimit,
  }
}

function serializeDateFields<T extends Record<string, any>>(
  filters: Omit<T, "page" | "limit">,
  dateFields: (keyof Omit<T, "page" | "limit">)[]
): any {
  const serialized: any = { ...filters }
  for (const field of dateFields) {
    const value: any = filters[field]
    if (value && typeof value === "object" && value instanceof Date) {
      serialized[field] = formatLocalDateTime(value)
    }
  }
  return serialized
}

function deserializeDateFields<T extends Record<string, any>>(
  stored: any,
  dateFields: (keyof Omit<T, "page" | "limit">)[]
): Omit<T, "page" | "limit"> {
  const deserialized: any = { ...stored }
  for (const field of dateFields) {
    const value = stored[field]
    if (value && typeof value === "string") {
      try {
        const date = parseLocalDateTime(value)
        if (!isNaN(date.getTime())) {
          deserialized[field] = date
        }
      } catch (error) {
        console.error(`Failed to parse date field ${String(field)}:`, error)
      }
    } else if (value && typeof value === "object" && value instanceof Date) {
      deserialized[field] = value
    }
  }
  return deserialized
}

export function getFilterStorageKey(namespace: string, version: number = 1): string {
  return `filters:${namespace}:v${version}`
}

export const FILTER_STORAGE_KEYS = {
  PRODUCT: getFilterStorageKey("product", 1),
  TELESALES_TASKS: getFilterStorageKey("telesales-tasks", 1),
  ORDER: getFilterStorageKey("order", 1),
} as const

/**
 * Hook generic để lưu và lấy filters từ sessionStorage
 * Quản lý toàn bộ query params bao gồm filters, page và limit
 * Tự động loại bỏ page và limit khi lưu vào storage
 * Page và limit được quản lý riêng, luôn reset về giá trị từ defaultFilters khi reload
 */
export function useFilterStorage<T extends Record<string, any>>({
  storageKey,
  defaultFilters,
  dateFields,
  serialize,
  deserialize,
}: UseFilterStorageOptions<T>): UseFilterStorageReturn<T> {
  // Lấy page và limit từ defaultFilters hoặc dùng mặc định
  const defaultPage = (defaultFilters.page as number | undefined) ?? 1
  const defaultLimit = (defaultFilters.limit as number | undefined) ?? 20

  const defaultFiltersWithoutPageLimit = excludePageAndLimit(defaultFilters)

  const [filters, setFiltersState] = useState<Omit<T, "page" | "limit">>(() => {
    if (typeof window === "undefined") return defaultFiltersWithoutPageLimit

    try {
      const stored = sessionStorage.getItem(storageKey)
      if (stored) {
        const parsed: StoredData = JSON.parse(stored)
        if (parsed.filters) {
          let deserializedFilters = parsed.filters

          if (deserialize) {
            deserializedFilters = deserialize(parsed.filters)
          } else if (dateFields && dateFields.length > 0) {
            deserializedFilters = deserializeDateFields(parsed.filters, dateFields)
          }

          return { ...defaultFiltersWithoutPageLimit, ...deserializedFilters }
        }
      }
    } catch (error) {
      console.error("Failed to parse stored filters:", error)
    }

    return defaultFiltersWithoutPageLimit
  })

  const [page, setPageState] = useState<number>(defaultPage)
  const [limit, setLimitState] = useState<number>(defaultLimit)

  useEffect(() => {
    if (typeof window === "undefined") return

    try {
      let filtersToStore = filters

      if (serialize) {
        filtersToStore = serialize(filters)
      } else if (dateFields && dateFields.length > 0) {
        filtersToStore = serializeDateFields(filters, dateFields)
      }

      const toStore: StoredData = {
        filters: filtersToStore,
      }
      sessionStorage.setItem(storageKey, JSON.stringify(toStore))
    } catch (error) {
      console.error("Failed to save filters to sessionStorage:", error)
    }
  }, [filters, storageKey, serialize, dateFields])

  const queryParams = useMemo<T>(() => {
    return {
      ...filters,
      page,
      limit,
    } as unknown as T
  }, [filters, page, limit])

  const setFilters = useCallback((newFilters: T) => {
    const filtersWithoutPageLimit = excludePageAndLimit(newFilters)
    setFiltersState(filtersWithoutPageLimit)
    const { page: newPage, limit: newLimit } = extractPageAndLimit(newFilters, defaultPage, defaultLimit)
    setPageState(newPage)
    setLimitState(newLimit)
  }, [defaultPage, defaultLimit])

  const updateFilter = useCallback((newPart: Partial<Omit<T, "page" | "limit">>) => {
    setFiltersState((prev) => {
      return { ...prev, ...newPart }
    })
    setPageState(defaultPage)
  }, [defaultPage])

  const setPage = useCallback((newPage: number) => {
    setPageState(newPage)
  }, [])

  const setLimit = useCallback((newLimit: number) => {
    setLimitState(newLimit)
    setPageState(defaultPage)
  }, [defaultPage])

  const resetFilters = useCallback(() => {
    setFiltersState(defaultFiltersWithoutPageLimit)
    setPageState(defaultPage)
    setLimitState(defaultLimit)
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(storageKey)
    }
  }, [defaultFiltersWithoutPageLimit, defaultPage, defaultLimit, storageKey])

  return {
    filters,
    page,
    limit,
    queryParams,
    setFilters,
    updateFilter,
    setPage,
    setLimit,
    resetFilters,
  }
}