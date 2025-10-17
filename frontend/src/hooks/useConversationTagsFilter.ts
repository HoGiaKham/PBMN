"use client"

import { useState, useEffect, useCallback } from "react"

const CONVERSATION_TAGS_FILTER_KEY = "conversation_tags_filter"

interface UseConversationTagsFilterProps {
  allTags: Array<{ id: number }>
  onTagsChange?: (tagIds: number[]) => void
}

export function useConversationTagsFilter({
  allTags,
  onTagsChange,
}: UseConversationTagsFilterProps) {
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])

  // Load tags filter từ localStorage khi component mount
  useEffect(() => {
    const savedTagIds = localStorage.getItem(CONVERSATION_TAGS_FILTER_KEY)
    if (savedTagIds) {
      try {
        const tagIds: number[] = JSON.parse(savedTagIds)
        setSelectedTagIds(tagIds)
      } catch {
        localStorage.removeItem(CONVERSATION_TAGS_FILTER_KEY)
      }
    }
  }, [])

  // Validate và clean up selectedTagIds khi allTags thay đổi
  useEffect(() => {
    if (allTags.length > 0 && selectedTagIds.length > 0) {
      const validTagIds = allTags.map((tag) => tag.id)
      const filteredTagIds = selectedTagIds.filter((id) => validTagIds.includes(id))

      if (filteredTagIds.length !== selectedTagIds.length) {
        setSelectedTagIds(filteredTagIds)
        
        // Update localStorage
        if (filteredTagIds.length > 0) {
          localStorage.setItem(CONVERSATION_TAGS_FILTER_KEY, JSON.stringify(filteredTagIds))
        } else {
          localStorage.removeItem(CONVERSATION_TAGS_FILTER_KEY)
        }

        onTagsChange?.(filteredTagIds)
      }
    }
  }, [allTags, selectedTagIds, onTagsChange])

  const handleTagsChange = useCallback(
    (tagIds: number[]) => {
      setSelectedTagIds(tagIds)

      // Lưu vào localStorage
      if (tagIds.length > 0) {
        localStorage.setItem(CONVERSATION_TAGS_FILTER_KEY, JSON.stringify(tagIds))
      } else {
        localStorage.removeItem(CONVERSATION_TAGS_FILTER_KEY)
      }

      onTagsChange?.(tagIds)
    },
    [onTagsChange]
  )

  const clearTagsFilter = useCallback(() => {
    setSelectedTagIds([])
    localStorage.removeItem(CONVERSATION_TAGS_FILTER_KEY)
    onTagsChange?.([])
  }, [onTagsChange])

  return {
    selectedTagIds,
    handleTagsChange,
    clearTagsFilter,
  }
}

