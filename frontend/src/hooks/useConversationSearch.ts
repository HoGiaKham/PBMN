"use client"

import { useState, useEffect, useCallback } from "react"
import { useDebouncedCallback } from "./useDebouncedCallback"

const CONVERSATION_SEARCH_KEY = "conversation_search"

interface UseConversationSearchProps {
  debounceMs?: number
  onSearchChange?: (search: string) => void
}

/**
 * useConversationSearch
 *
 * Hook quản lý search conversations với debounce và localStorage persistence.
 *
 * Chức năng:
 * 1. Quản lý search state với debounce (tránh gọi API quá nhiều)
 * 2. Lưu/Load search value từ localStorage (persist khi reload page)
 * 3. Cung cấp method clear search
 *
 * Cách dùng:
 * ```tsx
 * const { search, debouncedSearch, handleSearchChange, clearSearch } = useConversationSearch({
 *   debounceMs: 300,  // Optional, default 300ms
 *   onSearchChange: (value) => console.log('Search changed:', value)  // Optional callback
 * })
 *
 * // Dùng `search` cho input value
 * // Dùng `debouncedSearch` cho API call
 * ```
 *
 * @param debounceMs - Thời gian debounce (ms), default 300
 * @param onSearchChange - Optional callback khi search thay đổi
 *
 * @returns { search, debouncedSearch, handleSearchChange, clearSearch }
 */

export function useConversationSearch({
  debounceMs = 300,
  onSearchChange,
}: UseConversationSearchProps = {}) {
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")

  // Load search từ localStorage khi component mount
  useEffect(() => {
    const savedSearch = localStorage.getItem(CONVERSATION_SEARCH_KEY)
    if (savedSearch) {
      setSearch(savedSearch)
      setDebouncedSearch(savedSearch)
    }
  }, [])

  // Debounced search để tránh gọi API quá nhiều
  const debouncedSearchCallback = useDebouncedCallback(
    useCallback(
      (value: string) => {
        setDebouncedSearch(value)
        onSearchChange?.(value)
      },
      [onSearchChange],
    ),
    debounceMs,
  )

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value)

      // Lưu vào localStorage
      if (value.trim()) {
        localStorage.setItem(CONVERSATION_SEARCH_KEY, value)
      } else {
        localStorage.removeItem(CONVERSATION_SEARCH_KEY)
      }

      debouncedSearchCallback(value)
    },
    [debouncedSearchCallback],
  )

  const clearSearch = useCallback(() => {
    setSearch("")
    setDebouncedSearch("")
    localStorage.removeItem(CONVERSATION_SEARCH_KEY)
    onSearchChange?.("")
  }, [onSearchChange])

  return {
    search,
    debouncedSearch,
    handleSearchChange,
    clearSearch,
  }
}
