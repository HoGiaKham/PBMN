"use client"

import { useState, useEffect, useCallback } from "react"
import { type AdvancedSearchFilters } from "@/app/(private)/(telesale)/telesale/components/TelesaleHeaderSearch"

const STORAGE_KEY = "telesales-tasks-filters"
const DEFAULT_LIMIT = 30

interface StoredFilters extends AdvancedSearchFilters {
  limit?: number
}

interface UseFilterStorageOptions {
  storageKey?: string
  defaultFilters?: AdvancedSearchFilters
  defaultLimit?: number
}

interface UseFilterStorageReturn {
  filters: AdvancedSearchFilters
  limit: number
  setFilters: (filters: AdvancedSearchFilters) => void
  setLimit: (limit: number) => void
  clearFilters: () => void
}

/**
 * Hook để lưu và lấy filters từ localStorage
 * Lưu bền vững để khi reload trang vẫn giữ nguyên filters
 */
export function useFilterStorage({
  storageKey = STORAGE_KEY,
  defaultFilters = {},
  defaultLimit = DEFAULT_LIMIT,
}: UseFilterStorageOptions = {}): UseFilterStorageReturn {
  // Initialize từ localStorage hoặc default
  const [filters, setFiltersState] = useState<AdvancedSearchFilters>(() => {
    if (typeof window === "undefined") return defaultFilters

    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed: StoredFilters = JSON.parse(stored)
        // Convert date strings back to Date objects
        const filtersWithDates: AdvancedSearchFilters = {
          ...parsed,
          fromDate: parsed.fromDate ? new Date(parsed.fromDate) : undefined,
          toDate: parsed.toDate ? new Date(parsed.toDate) : undefined,
        }
        // Remove limit from filters (separate state)
        delete (filtersWithDates as any).limit
        return { ...defaultFilters, ...filtersWithDates }
      }
    } catch (error) {
      console.error("Failed to parse stored filters:", error)
    }

    return defaultFilters
  })

  const [limit, setLimitState] = useState<number>(() => {
    if (typeof window === "undefined") return defaultLimit

    try {
      const stored = localStorage.getItem(storageKey)
      if (stored) {
        const parsed: StoredFilters = JSON.parse(stored)
        return parsed.limit ?? defaultLimit
      }
    } catch (error) {
      console.error("Failed to parse stored limit:", error)
    }

    return defaultLimit
  })

  // Lưu vào localStorage mỗi khi filters thay đổi
  useEffect(() => {
    if (typeof window === "undefined") return

    try {
      const toStore: StoredFilters = {
        ...filters,
        limit,
      }
      // Convert Date objects to ISO strings for storage (local datetime, không convert timezone)
      const serializable: any = { ...toStore }
      if (toStore.fromDate) {
        // Lưu local datetime, không dùng toISOString() vì nó convert sang UTC
        const d = toStore.fromDate
        serializable.fromDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${String(d.getMilliseconds()).padStart(3, "0")}`
      }
      if (toStore.toDate) {
        const d = toStore.toDate
        serializable.toDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${String(d.getMilliseconds()).padStart(3, "0")}`
      }
      localStorage.setItem(storageKey, JSON.stringify(serializable))
    } catch (error) {
      console.error("Failed to save filters to localStorage:", error)
    }
  }, [filters, limit, storageKey])

  const setFilters = useCallback((newFilters: AdvancedSearchFilters) => {
    setFiltersState(newFilters)
  }, [])

  const setLimit = useCallback((newLimit: number) => {
    setLimitState(newLimit)
  }, [])

  const clearFilters = useCallback(() => {
    setFiltersState(defaultFilters)
    setLimitState(defaultLimit)
    if (typeof window !== "undefined") {
      localStorage.removeItem(storageKey)
    }
  }, [defaultFilters, defaultLimit, storageKey])

  return {
    filters,
    limit,
    setFilters,
    setLimit,
    clearFilters,
  }
}
