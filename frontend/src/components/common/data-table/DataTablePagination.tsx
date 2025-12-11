"use client"

import clsx from "clsx"
import { LuArrowLeft as ArrowLeft, LuArrowRight as ArrowRight } from "react-icons/lu"
import ReactPaginate, { type ReactPaginateProps } from "react-paginate"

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
        previousLabel={<ArrowLeft size={16} />}
        nextLabel={<ArrowRight size={16} />}
        breakLabel="…"
        renderOnZeroPageCount={null}
        containerClassName="flex items-center gap-2 select-none"
        pageLinkClassName={clsx(style.base)}
        activeLinkClassName="!bg-primary !text-white"
        previousClassName={clsx(style.base, style.navigate)}
        nextClassName={clsx(style.base, style.navigate)}
        breakClassName="p-2 text-slate-700"
        disabledClassName="opacity-40 cursor-not-allowed"
      />
    </nav>
  )
}

const style = {
  base: clsx(
    "outline-none p-0 min-w-[36px] h-[36px] rounded-full inline-flex items-center justify-center text-[0.85rem]",
    "font-semibold text-slate-900 hover:bg-primary-bg hover:text-primary transition-all duration-200",
  ),
  navigate: "bg-slate-100",
}
