"use client"

import { useState, useEffect, useCallback } from "react"

const CONVERSATION_SEARCH_KEY = "conversation_search"

interface UseConversationSearchProps {
  onSearchChange?: (search: string) => void
}

/**
 * useConversationSearch
 *
 * Hook quản lý search conversations với localStorage persistence.
 * Search chỉ trigger khi user nhấn Enter hoặc click icon search.
 *
 * @param onSearchChange - Optional callback khi search thay đổi (khi user trigger search)
 *
 * @returns { search, handleSearchChange, clearSearch }
 */
export function useConversationSearch({
  onSearchChange,
}: UseConversationSearchProps = {}) {
  const [search, setSearch] = useState("")

  // Load search từ localStorage khi component mount
  useEffect(() => {
    const savedSearch = localStorage.getItem(CONVERSATION_SEARCH_KEY)
    if (savedSearch) {
      setSearch(savedSearch)
      onSearchChange?.(savedSearch)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearch(value)

      // Lưu vào localStorage
      if (value.trim()) {
        localStorage.setItem(CONVERSATION_SEARCH_KEY, value)
      } else {
        localStorage.removeItem(CONVERSATION_SEARCH_KEY)
      }
    },
    [],
  )

  const handleSearch = useCallback(
    (value: string) => {
      setSearch(value)
      
      // Lưu vào localStorage
      if (value.trim()) {
        localStorage.setItem(CONVERSATION_SEARCH_KEY, value)
      } else {
        localStorage.removeItem(CONVERSATION_SEARCH_KEY)
      }

      // Trigger search callback
      onSearchChange?.(value)
    },
    [onSearchChange],
  )

  const clearSearch = useCallback(() => {
    setSearch("")
    localStorage.removeItem(CONVERSATION_SEARCH_KEY)
    onSearchChange?.("")
  }, [onSearchChange])

  return {
    search,
    handleSearchChange,
    handleSearch,
    clearSearch,
  }
}
