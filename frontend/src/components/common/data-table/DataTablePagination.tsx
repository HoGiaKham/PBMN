"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import ReactPaginate, { ReactPaginateProps } from "react-paginate"

export type DataTablePaginationProps = {
  pageCount: number // tổng số trang
  currentPage: number // 1-based
  onPageChange: (page: number) => void // 1-based
  className?: string
}

export default function DataTablePagination({
  pageCount,
  currentPage,
  onPageChange,
  className,
}: DataTablePaginationProps) {
  const handleChange: ReactPaginateProps["onPageChange"] = (item) => {
    onPageChange(item.selected + 1) // 0-based -> 1-based
  }

  return (
    <nav aria-label="Pagination" className={className}>
      <ReactPaginate
        pageCount={pageCount}
        onPageChange={handleChange}
        forcePage={Math.max(0, currentPage - 1)}
        previousLabel={<ChevronLeft size={18} />}
        nextLabel={<ChevronRight size={18} />}
        breakLabel="…"
        renderOnZeroPageCount={null}
        containerClassName="flex items-center gap-2 select-none"
        pageLinkClassName="px-5 py-1.5 min-h-[32px] flex items-center justify-center hover:bg-gray-100 transition-all duration-300 text-sm rounded"
        activeLinkClassName="bg-primary text-white"
        previousClassName="px-3 py-1.5 min-h-[32px] flex items-center justify-center bg-gray-200 transition-all duration-300 rounded-df"
        nextClassName="px-3 py-1.5 min-h-[32px] flex items-center justify-center bg-gray-200 transition-all duration-300 rounded-df"
        breakClassName="px-3 py-1.5 min-h-[32px]"
        disabledClassName="opacity-50 cursor-not-allowed"
      />
    </nav>
  )
}
