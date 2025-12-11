import InfiniteFooter from "@/components/common/InfiniteFooter"
import type { FacebookAdset } from "@/features/facebook/types"
import { getCoreRowModel, useReactTable } from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { useActiveTableConfig } from "../../../provider.active-config"
import BodyVirtual from "../BodyVirtual"
import Header from "../Header"
import { makeColumnsForAdset } from "../generate-columns/generate-columns"
import { useDragHorizontalScroll } from "../useDragHorizontalScroll"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"

type DataLike = FacebookAdset[] | { items: FacebookAdset[]; hasMore?: boolean }

export type AdsetTableProps = {
  data: DataLike | null | undefined
  hasMore?: boolean
  isFetchingMore?: boolean
  onLoadMore?: () => void | Promise<any>
  onNameClick?: (row: FacebookAdset) => void
  onView?: (row: FacebookAdset) => void
  onToggleStatus?: (row: FacebookAdset) => void // optional, giống CampaignTable
}

export default function AdsetTable({
  data,
  hasMore: hasMoreProp,
  isFetchingMore = false,
  onLoadMore,
  onNameClick,
  onView,
  onToggleStatus,
}: AdsetTableProps) {
  const [loading, setLoading] = useState<boolean>(false)
  const { activeConfig } = useActiveTableConfig()

  const items: FacebookAdset[] = useMemo(() => {
    return Array.isArray(data) ? data : (data?.items ?? [])
  }, [data])

  const hasMore =
    typeof hasMoreProp === "boolean" ? hasMoreProp : Array.isArray(data) ? false : !!data?.hasMore

  const columns = useMemo(() => {
    return makeColumnsForAdset({
      onNameClick,
      onView,
      onToggleStatus: async (row) => {
        if (!onToggleStatus) return
        setLoading(true)
        try {
          await onToggleStatus(row)
        } finally {
          setLoading(false)
        }
      },
      activeConfig,
    })
  }, [onNameClick, onView, onToggleStatus, activeConfig])

  const table = useReactTable({
    data: items,
    columns,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
  })

  const containerRef = useRef<HTMLDivElement | null>(null)
  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => 60,
    getItemKey: (i) => items[i].id ?? `tmp-${i}`,
    overscan: 8,
  })

  const dragHeaderProps = useDragHorizontalScroll(containerRef)

  useEffect(() => {
    const el = containerRef.current
    if (!el || !onLoadMore) return
    const onScroll = () => {
      const threshold = 600
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight
      if (distance < threshold && hasMore && !isFetchingMore) {
        onLoadMore()
      }
    }
    el.addEventListener("scroll", onScroll)
    return () => el.removeEventListener("scroll", onScroll)
  }, [onLoadMore, hasMore, isFetchingMore])

  const getColStyle = (colId: string): React.CSSProperties => {
    const size = table.getColumn(colId)?.getSize?.() ?? 150
    return { width: size, minWidth: size, maxWidth: size }
  }

  const virtualRows = rowVirtualizer.getVirtualItems()
  const totalSize = rowVirtualizer.getTotalSize()

  return (
    <div className="flex h-[70vh] flex-col overflow-hidden rounded-b-lg border border-line bg-white relative">
      <TableLoadingOverlay show={loading} text={"Đang cập nhật dữ liệu"} />
      <div ref={containerRef} className="relative h-full overflow-auto custom-scrollbar">
        <Header
          headerGroups={table.getHeaderGroups()}
          getColStyle={getColStyle}
          dragScrollProps={dragHeaderProps}
        />
        <BodyVirtual
          table={table}
          virtualRows={virtualRows as any}
          totalSize={totalSize}
          getColStyle={getColStyle}
        />
      </div>
      <InfiniteFooter
        hasNextPage={hasMore}
        isFetchingNextPage={isFetchingMore}
        canFetchNextPage={!!onLoadMore}
        total={items.length}
      />
    </div>
  )
}
