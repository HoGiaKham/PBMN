"use client"

import { useEffect, useRef, ReactNode, memo } from "react"

interface InfiniteScrollListProps {
  children: ReactNode
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  onLoadMore: () => void
  className?: string
}

// Reusable infinite scroll container với memo
export const InfiniteScrollList = memo(function InfiniteScrollList({
  children,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  className = "",
}: InfiniteScrollListProps) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = listRef.current
    if (!el) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el
      // Trigger khi gần cuối 200px
      if (scrollTop + clientHeight >= scrollHeight - 200) {
        if (hasNextPage && !isFetchingNextPage) onLoadMore()
      }
    }

    el.addEventListener("scroll", handleScroll)
    return () => el.removeEventListener("scroll", handleScroll)
  }, [hasNextPage, isFetchingNextPage, onLoadMore])

  return (
    <div ref={listRef} className={`custom-scrollbar flex-1 overflow-y-scroll ${className}`}>
      {children}
      {isFetchingNextPage && (
        <div className="py-3 text-center text-slate-500 text-sm">Đang tải thêm...</div>
      )}
    </div>
  )
})

