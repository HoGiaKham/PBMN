"use client"

import { Tag } from "@/features/conversation-tags"
import { useState, useEffect, useCallback } from "react"

const CONVERSATION_TAGS_FILTER_KEY = "conversation_tags_filter"

interface UseConversationTagsFilterProps {
  allTags: Array<Tag>
  onTagsChange?: (tagIds: string[]) => void
}

/**
 * useConversationTagsFilter
 *
 * Hook quản lý filter conversations theo tags với localStorage persistence.
 *
 * Chức năng:
 * 1. Quản lý danh sách tag IDs được chọn để filter
 * 2. Lưu/Load filter từ localStorage (persist khi reload page)
 * 3. Auto validate và clean up tag IDs không còn tồn tại
 * 4. Cung cấp method clear filter
 *
 * Cách dùng:
 * ```tsx
 * const { selectedTagIds, handleTagsChange, clearTagsFilter } = useConversationTagsFilter({
 *   allTags,  // Danh sách tất cả tags có trong system
 *   onTagsChange: (tagIds) => console.log('Tags changed:', tagIds)  // Optional callback
 * })
 *
 * // selectedTagIds dùng để pass vào API filter
 * // handleTagsChange để update khi user chọn/bỏ chọn tags
 * ```
 *
 * @param allTags - Danh sách tất cả tags (để validate)
 * @param onTagsChange - Optional callback khi tags filter thay đổi
 *
 * @returns { selectedTagIds, handleTagsChange, clearTagsFilter }
 */

export function useConversationTagsFilter({
  allTags,
  onTagsChange,
}: UseConversationTagsFilterProps) {
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])

  // Load tags filter từ localStorage khi component mount
  useEffect(() => {
    const savedTagIds = localStorage.getItem(CONVERSATION_TAGS_FILTER_KEY)
    if (savedTagIds) {
      try {
        const tagIds: string[] = JSON.parse(savedTagIds)
        setSelectedTagIds(tagIds)
      } catch {
        localStorage.removeItem(CONVERSATION_TAGS_FILTER_KEY)
      }
    }
  }, [])

  // Validate và clean up selectedTagIds khi allTags thay đổi
  useEffect(() => {
    if (allTags.length > 0 && selectedTagIds.length > 0) {
      const validTagIds = allTags.map((tag) => tag.globalKey)
      const filteredTagIds = selectedTagIds.filter((key) => validTagIds.includes(key))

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
    (tagIds: string[]) => {
      setSelectedTagIds(tagIds)

      // Lưu vào localStorage
      if (tagIds.length > 0) {
        localStorage.setItem(CONVERSATION_TAGS_FILTER_KEY, JSON.stringify(tagIds))
      } else {
        localStorage.removeItem(CONVERSATION_TAGS_FILTER_KEY)
      }

      onTagsChange?.(tagIds)
    },
    [onTagsChange],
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
