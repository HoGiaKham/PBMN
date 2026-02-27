"use client"

import React, { useMemo, useState, useCallback } from "react"
import { LuFileOutput, LuEye, LuSearch, LuRotateCcw } from "react-icons/lu"
import clsx from "clsx"

// Components
import PageHeader from "@/components/common/PageHeader"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import StatusBadge from "@/components/common/StatusBadge"
import SearchInput from "@/components/common/form/SearchInput" // SearchInput của dự án bạn
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

// Hooks & Features
import { formatDate } from "@/lib/server"
import { useFilterStorage } from "@/hooks/useFilterStorage"
import { 
    useStockIssuesQuery, 
} from "@/features/inventory/queries/useStockIssuesQuery"
import { 
    StockIssueStatus, 
    type StockIssue, 
    type GetStockIssuesParams 
} from "@/features/inventory/types/stock-issue.types"
import { useWarehousesQuery } from "@/features/inventory/queries/useWarehousesQuery" // Dùng để filter theo kho
import StockIssueDetailModal from "./components/StockIssueDetailModal"

export default function StockIssuesPage() {
  // 1. State Modal
  const [detailModal, setDetailModal] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null
  })

  // 2. Filter Hook
  const { filters, updateFilters, resetFilters } = useFilterStorage<GetStockIssuesParams>({
    storageKey: "STOCK_ISSUES_FILTERS",
    defaultFilters: { 
        page: 1, 
        limit: 20, 
        search: "",
        warehouseId: undefined 
    },
  })

  // 3. Queries
  const { data, isLoading, isRefetching } = useStockIssuesQuery(filters)
  // Lấy danh sách kho để làm filter dropdown
  const { data: warehouseData } = useWarehousesQuery({ page: 1, limit: 100, status: "ACTIVE" })

  // 4. Handlers
  const handleOpenDetail = useCallback((id: string) => {
    setDetailModal({ isOpen: true, id })
  }, [])

  // 5. Columns Configuration
  const columns: DataColumn<StockIssue>[] = useMemo(() => [
    {
      key: "action",
      label: "Chi tiết",
      className: "w-[80px] text-center",
      render: (_, row) => (
        <div className="flex justify-center">
          <SingleIconButton 
            icon={<LuEye size={18} />} 
            variant="primary" 
            title="Xem chi tiết phiếu"
            onClick={() => handleOpenDetail(row.id)}
          />
        </div>
      )
    },
    { 
      key: "code", 
      label: "Mã phiếu", 
      className: "w-[150px]",
      render: (_, row) => (
        <button 
            onClick={() => handleOpenDetail(row.id)}
            className="font-bold text-blue-600 hover:underline text-left"
        >
            {row.code}
        </button> 
      )
    },
    { 
        key: "order", 
        label: "Đơn hàng", 
        className: "w-[140px]",
        render: (_, row) => (
            row.order ? (
                <span className="text-slate-700 font-medium cursor-pointer hover:text-primary transition-colors">
                    #{row.order.orderNumber}
                </span>
            ) : <span className="text-slate-400 italic">--</span>
        ) 
    },
    { 
      key: "warehouse", 
      label: "Kho xuất", 
      className: "min-w-[180px]",
      render: (_, row) => <div className="font-medium text-slate-800">{row.warehouse?.name}</div> 
    },
    { 
      key: "issueDate", 
      label: "Ngày xuất", 
      className: "w-[160px]",
      render: (_, row) => <div className="text-slate-500">{formatDate(row.issueDate, "HH:mm dd/MM/yyyy")}</div> 
    },
    { 
      key: "createdBy", 
      label: "Người tạo", 
      className: "w-[160px]",
      render: (_, row) => (
        <div className="text-sm truncate max-w-[150px]" title={row.createdBy?.fullName}>
            {row.createdBy?.fullName || "Hệ thống"}
        </div>
      ) 
    },
    { 
      key: "status", 
      label: "Trạng thái",
      className: "w-[140px]",
      render: (_, row) => {
        // Map status backend sang variant StatusBadge của bạn
        if (row.status === StockIssueStatus.EXPORTED) 
            return <StatusBadge variant="active" label="Đã xuất kho" />
        return <StatusBadge variant="failed" label="Đã hủy" />
      }
    },
  ], [handleOpenDetail])

  return (
    <section className="h-full flex flex-col pb-4">
      {/* HEADER */}
      <PageHeader 
        title="Phiếu xuất kho"
        subTitle="Lịch sử xuất kho bán hàng tự động từ vận đơn"
        icon={<LuFileOutput size={24} className="text-primary"/>}
        actions={[]} // Không có nút tạo thủ công
      />

      {/* FILTER BAR */}
      <div className="bg-white border-b border-gray-100 px-content py-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
             {/* Search Input (Chiếm nhiều không gian) */}
            <div className="col-span-1 md:col-span-6 lg:col-span-8">
                <label className="text-[0.8rem] font-semibold text-slate-700 mb-1.5 block">
                    Tìm kiếm
                </label>
                <SearchInput 
                    placeholder="Tìm theo mã phiếu, mã đơn hàng..."
                    defaultValue={filters.search}
                    onChange={(val) => updateFilters({ search: val, page: 1 })}
                    className="w-full"
                />
            </div>

            {/* Filter Warehouse & Reset (Bên phải) */}
            <div className="col-span-1 md:col-span-6 lg:col-span-4">
                <label className="text-[0.8rem] font-semibold text-slate-700 mb-1.5 block">
                    Lọc theo kho
                </label>
                <div className="flex items-center gap-2">
                    <div className="flex-1">
                        <DefaultSelectDropdown 
                            options={warehouseData?.data || []}
                            value={filters.warehouseId}
                            onChange={(opt) => updateFilters({ warehouseId: opt?.id, page: 1 })}
                            getLabel={(w) => w.name}
                            getValue={(w) => w.id}
                            placeholder="Tất cả kho"
                            allowClear
                        />
                    </div>
                     <button
                        onClick={resetFilters}
                        className={clsx(
                          "h-[38px] w-[38px] min-w-[38px] flex items-center justify-center rounded-md border border-line bg-white",
                          "text-slate-500 hover:text-primary hover:border-primary hover:bg-slate-50 transition-all",
                          "active:scale-95 shadow-sm"
                        )}
                        title="Đặt lại bộ lọc"
                      >
                        <LuRotateCcw size={18} />
                      </button>
                </div>
            </div>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="p-content mt-4 flex-1 min-h-0">
          <DataTable 
            data={data?.data || []}
            columns={columns}
            loading={isLoading || isRefetching}
            
            // Pagination
            page={data?.page ?? 1}
            limit={data?.limit ?? 20}
            totalItems={data?.total ?? 0}
            onPageChange={(p) => updateFilters({ page: p })}
            setLimit={(l) => updateFilters({ limit: l })}
            
            emptyMessage="Chưa có phiếu xuất kho nào được tạo."
          />
      </div>

      {/* MODAL CHI TIẾT */}
      <StockIssueDetailModal 
        isOpen={detailModal.isOpen}
        issueId={detailModal.id}
        onClose={() => setDetailModal({ isOpen: false, id: null })}
      />
    </section>
  )
}