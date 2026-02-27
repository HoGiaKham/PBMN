"use client"

import { useMemo, useState } from "react"
import { LuFileInput, LuEye, LuCirclePlus } from "react-icons/lu" 

// Components
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import PageHeader from "@/components/common/PageHeader"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import StatusBadge from "@/components/common/StatusBadge" 
import { formatDate, formatViCurrency } from "@/lib/server"

// Modal Component
import CreateStockEntryModal from "./components/CreateStockEntryModal"

// Hooks & Types
import { 
  useStockEntriesQuery, 
  StockEntryType, 
  StockEntryStatus,
  type StockEntry 
} from "@/features/inventory"
import { useFilterStorage } from "@/hooks/useFilterStorage"

export default function StockEntriesPage() {
  // 1. Quản lý Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  // 2. Quản lý Filter & Pagination (Lưu vào URL để reload không mất trạng thái)
  const { filters, updateFilters } = useFilterStorage({
    storageKey: "STOCK_ENTRY_FILTERS",
    defaultFilters: { page: 1, limit: 10 }
  })

  // 3. Lấy dữ liệu từ API
  const { data, isLoading, isRefetching } = useStockEntriesQuery(filters)

  // 4. Helper format loại phiếu hiển thị cho đẹp
  const getTypeName = (type: StockEntryType) => {
    switch (type) {
      case StockEntryType.IMPORT: return "Nhập hàng mua"
      case StockEntryType.RETURN: return "Nhập hoàn trả"
      case StockEntryType.TRANSFER: return "Điều chuyển"
      case StockEntryType.ADJUSTMENT: return "Cân bằng kho"
      default: return type
    }
  }

  // 5. Cấu hình cột cho bảng
  const columns: DataColumn<StockEntry>[] = useMemo(() => [
    {
      key: "action",
      label: "Hành động",
      className: "w-[80px] text-center",
      render: (_, row) => (
        <div className="flex justify-center">
          <SingleIconButton 
            icon={<LuEye size={18} />} 
            variant="primary"
            title="Xem chi tiết"
            onClick={() => alert(`Tính năng xem chi tiết phiếu ${row.code} đang phát triển`)} 
          />
        </div>
      )
    },
    { 
      key: "code", 
      label: "Mã phiếu", 
      className: "w-[150px] font-bold text-blue-700",
      render: (_, row) => row.code 
    },
    { 
      key: "warehouse", 
      label: "Kho nhập", 
      className: "min-w-[180px]",
      render: (_, row) => (
        <div>
          <div className="font-medium text-slate-800">{row.warehouse?.name || "---"}</div>
          <div className="text-xs text-slate-500">{row.warehouse?.code}</div>
        </div>
      )
    },
    { 
      key: "type", 
      label: "Loại phiếu", 
      className: "w-[150px]",
      render: (_, row) => <span className="text-slate-700">{getTypeName(row.type)}</span>
    },
    { 
      key: "entryDate", 
      label: "Ngày nhập", 
      className: "w-[140px]",
      render: (_, row) => <div>{formatDate(row.entryDate)}</div> 
    },
    { 
      key: "status", 
      label: "Trạng thái",
      className: "w-[120px]",
      render: (_, row) => {
        // --- LOGIC MAP STATUS AN TOÀN ---
        // Map status của BE sang variant có sẵn trong StatusBadge cũ
        // active = xanh lá, pending = vàng, failed = đỏ
        const variantMap: Record<string, "active" | "pending" | "failed"> = {
           [StockEntryStatus.COMPLETED]: "active",
           [StockEntryStatus.PENDING]: "pending",
           [StockEntryStatus.CANCELLED]: "failed"
        }
        
        // Map chữ hiển thị tiếng Việt
        const labelMap: Record<string, string> = {
            [StockEntryStatus.COMPLETED]: "Hoàn thành",
            [StockEntryStatus.PENDING]: "Chờ xử lý",
            [StockEntryStatus.CANCELLED]: "Đã hủy"
        }

        // Fallback an toàn nếu gặp status lạ
        const variant = variantMap[row.status] || "pending"
        const label = labelMap[row.status] || row.status

        return <StatusBadge variant={variant} label={label} />
      }
    },
    { 
      key: "totalAmount", 
      label: "Tổng tiền", 
      className: "text-right font-medium min-w-[150px]",
      render: (_, row) => formatViCurrency(row.totalAmount)
    },
  ], [])

  return (
    <section className="h-full flex flex-col">
      {/* HEADER */}
      <PageHeader 
        title="Quản lý phiếu nhập kho"
        subTitle="Theo dõi lịch sử nhập hàng vào kho"
        icon={<LuFileInput size={24} className="text-primary"/>}
        actions={[
             { 
               label: "Tạo phiếu nhập", 
               icon: <LuCirclePlus size={18}/>,
               variant: "primary",
               onClick: () => setIsCreateModalOpen(true) 
             }
        ]}
      />

      {/* TABLE CONTENT */}
      <div className="p-content mt-4 flex-1 min-h-0">
          <DataTable 
            data={data?.data || []}
            columns={columns}
            loading={isLoading || isRefetching}
            
            // Pagination Real
            page={data?.page || 1}
            limit={data?.limit || 10}
            totalItems={data?.total || 0}
            onPageChange={(p) => updateFilters({ page: p })}
            
            emptyMessage="Chưa có phiếu nhập kho nào."
          />
      </div>

      {/* MODAL */}
      <CreateStockEntryModal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
      />
    </section>
  )
}