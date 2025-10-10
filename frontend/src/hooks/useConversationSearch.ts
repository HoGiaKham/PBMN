"use client"

import { useState, useEffect, useCallback } from "react"
import { useDebouncedCallback } from "./useDebouncedCallback"

const CONVERSATION_SEARCH_KEY = "conversation_search"

interface UseConversationSearchProps {
  debounceMs?: number
  onSearchChange?: (search: string) => void
}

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
    useCallback((value: string) => {
      setDebouncedSearch(value)
      onSearchChange?.(value)
    }, [onSearchChange]),
    debounceMs
  )

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value)
    
    // Lưu vào localStorage
    if (value.trim()) {
      localStorage.setItem(CONVERSATION_SEARCH_KEY, value)
    } else {
      localStorage.removeItem(CONVERSATION_SEARCH_KEY)
    }
    
    debouncedSearchCallback(value)
  }, [debouncedSearchCallback])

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
