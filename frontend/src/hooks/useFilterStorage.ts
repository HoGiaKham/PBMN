"use client"

import { useState, useEffect, useCallback } from "react"
import { storage } from "@/lib/storage"

interface UseFilterStorageOptions<T extends Record<string, any>> {
  storageKey: string
  defaultFilters: T
  overrideFilters?: Partial<T>
}

interface UseFilterStorageReturn<T extends Record<string, any>> {
  filters: T
  setFilters: (filters: T) => void
  updateFilters: (partial: Partial<T>) => void
  resetFilters: () => void
}

export function getFilterStorageKey(namespace: string, version: number = 1): string {
  return `filters:${namespace}:v${version}`
}

export const FILTER_STORAGE_KEYS = {
  PRODUCT: getFilterStorageKey("product", 1),
  TELESALES_TASKS: getFilterStorageKey("telesales-tasks", 1),
  TELESALES_MARKETING_TASKS: getFilterStorageKey("telesales-marketing-tasks", 1),
  ORDER: getFilterStorageKey("order", 1),
  EMPLOYEE: getFilterStorageKey("employee", 1),
  EMPLOYEE_FLOW_COMMISSION: getFilterStorageKey("employee-flow-commission", 1),
} as const

export function useFilterStorage<T extends Record<string, any>>({
  storageKey,
  defaultFilters,
  overrideFilters,
}: UseFilterStorageOptions<T>): UseFilterStorageReturn<T> {
  const [filters, setFiltersState] = useState<T>(() => {
    if (typeof window === "undefined") return defaultFilters

    const stored = storage.get<T>(storageKey)
    if (!stored) return defaultFilters

    return {
      ...defaultFilters,
      ...stored,
      ...(overrideFilters ?? {}),
    }
  })

  // persist
  useEffect(() => {
    storage.set(storageKey, filters)
  }, [storageKey, filters])

  const setFilters = useCallback((next: T) => {
    setFiltersState(next)
  }, [])

  const updateFilters = useCallback((partial: Partial<T>) => {
    setFiltersState((prev) => ({
      ...prev,
      ...partial,
    }))
  }, [])

  const resetFilters = useCallback(() => {
    setFiltersState(defaultFilters)
    storage.remove(storageKey)
  }, [defaultFilters, storageKey])

  return {
    filters,
    setFilters,
    updateFilters,
    resetFilters,
  }
}
