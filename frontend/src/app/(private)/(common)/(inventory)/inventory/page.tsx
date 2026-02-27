"use client"

import React, { useMemo, useState, useCallback } from "react"
import { 
  LuPackage, 
  LuCirclePlus, 
  LuPencil, 
  LuTrash2,
  LuEye // Import thêm icon xem chi tiết
} from "react-icons/lu"
import { useRouter } from "next/navigation" // Import useRouter để điều hướng

// --- Components (Shared & UI) ---
import PageHeader, { type HeaderAction } from "@/components/common/PageHeader"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import StatusBadge from "@/components/common/StatusBadge"
import { showToast } from "@/components/common/ToastMessage"
import { formatDate } from "@/lib/server"
import WarehouseModal from "./components/WarehouseModal"
import WarehouseFilter from "./components/WarehouseFilter"
// --- Hooks & Features ---
import { useFilterStorage } from "@/hooks/useFilterStorage"
import { 
  useWarehousesQuery, 
  deleteWarehouse, 
  WarehouseStatus, 
  type Warehouse, 
  type GetAllWarehousesParams 
} from "@/features/inventory"

export default function InventoryPage() {
  const router = useRouter() // Khởi tạo router

  // 1. State quản lý Modal (Create/Edit chung 1 state)
  const [modalState, setModalState] = useState<{
    isOpen: boolean
    data: Warehouse | null
  }>({ isOpen: false, data: null })

  // 2. Filter Hook - Quản lý URL params (page, limit, search, status)
  const { filters, updateFilters, resetFilters } = useFilterStorage<GetAllWarehousesParams>({
    storageKey: "INVENTORY_FILTERS",
    defaultFilters: { 
      page: 1, 
      limit: 20, 
      search: "", 
      status: undefined 
    },
  })

  // 3. Query Data (React Query)
  const { data, isLoading, refetch, isRefetching } = useWarehousesQuery(filters)

  // 4. Handlers (Xử lý sự kiện)
  const handleOpenCreate = useCallback(() => {
    setModalState({ isOpen: true, data: null })
  }, [])

  const handleOpenEdit = useCallback((warehouse: Warehouse) => {
    setModalState({ isOpen: true, data: warehouse })
  }, [])

  // Handler xem chi tiết kho
  const handleViewDetail = useCallback((warehouse: Warehouse) => {
    router.push(`/inventory/${warehouse.id}`)
  }, [router])

  const handleDelete = useCallback(async (row: Warehouse) => {
    // Confirm native hoặc custom modal tùy dự án
    if (!confirm(`Bạn có chắc chắn muốn xóa kho "${row.name}"?`)) return

    try {
      await deleteWarehouse(row.id)
      showToast({ status: "success", title: "Xóa kho thành công" })
      refetch() // Refresh lại bảng sau khi xóa
    } catch (error: any) {
      showToast({ 
        status: "failed", 
        title: "Xóa thất bại", 
        content: error?.message || "Vui lòng thử lại sau" 
      })
    }
  }, [refetch])

  // 5. Cấu hình Actions cho PageHeader
  const headerActions: HeaderAction[] = useMemo(() => [
    {
      label: "Tạo kho mới",
      icon: <LuCirclePlus size={18} />,
      onClick: handleOpenCreate,
      variant: "primary",
    },
  ], [handleOpenCreate])

  // 6. Cấu hình Cột cho DataTable
  const columns: DataColumn<Warehouse>[] = useMemo(() => [
    {
      key: "action",
      label: "Hành động",
      className: "w-[120px] text-center", // Tăng chiều rộng cột hành động một chút
      render: (_, row) => (
        <div className="flex justify-center gap-2">
          {/* Nút Xem chi tiết */}
          <SingleIconButton 
            icon={<LuEye size={14} />} 
            onClick={() => handleViewDetail(row)} 
            title="Xem chi tiết" 
            variant="primary"
          />
          <SingleIconButton 
            icon={<LuPencil size={14} />} 
            onClick={() => handleOpenEdit(row)} 
            title="Chỉnh sửa" 
            variant="primary" 
          />
          <SingleIconButton 
            icon={<LuTrash2 size={14} />} 
            onClick={() => handleDelete(row)} 
            title="Xóa" 
            variant="danger" 
          />
        </div>
      ),
    },
    {
      key: "code",
      label: "Mã kho",
      className: "w-[150px] font-medium text-blue-700",
      render: (_, row) => (
        <button 
          onClick={() => handleOpenEdit(row)} 
          className="hover:underline text-left"
        >
          {row.code}
        </button>
      )
    },
    { 
      key: "name", 
      label: "Tên kho", 
      className: "min-w-[200px] max-w-[300px]", 
      render: (_, row) => <div className="font-medium">{row.name}</div> 
    },
    { 
      key: "address", 
      label: "Địa chỉ", 
      className: "min-w-[250px]", 
      render: (_, row) => <div className="truncate" title={row.address}>{row.address}</div> 
    },
    {
      key: "phoneNumber",
      label: "SĐT",
      className: "w-[150px]",
      render: (_, row) => <div>{row.phoneNumber || "-"}</div>
    },
    {
      key: "status",
      label: "Trạng thái",
      className: "w-[140px]",
      render: (_, row) => (
        <StatusBadge 
          variant={row.status === WarehouseStatus.ACTIVE ? "active" : "inactive"} 
          label={row.status === WarehouseStatus.ACTIVE ? "Hoạt động" : "Tạm dừng"} 
        />
      )
    },
    {
      key: "updatedAt",
      label: "Cập nhật lần cuối",
      className: "w-[160px]",
      render: (_, row) => <div className="text-slate-500">{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
    }
  ], [handleDelete, handleOpenEdit, handleViewDetail]) // Thêm handleViewDetail vào dependency array

  // --- RENDER ---
  return (
    <section className="h-full flex flex-col pb-4">
      {/* HEADER */}
      <PageHeader
        title="Quản lý kho hàng"
        subTitle="Danh sách các kho trong hệ thống"
        icon={<LuPackage className="text-primary" size={24} />}
        actions={headerActions}
      />

      {/* FILTER & TOOLS */}
      <div className="bg-white border-b border-gray-100 px-content py-4">
        <WarehouseFilter 
          filters={filters} 
          onUpdate={updateFilters} 
          onReset={resetFilters} 
        />
      </div>

      {/* DATA TABLE */}
      <div className="p-content mt-4 flex-1 min-h-0">
        <DataTable
          // Data
          data={data?.data || []}
          columns={columns}
          loading={isLoading || isRefetching}
          
          // Pagination & Limits (Sử dụng toán tử ?? để tránh lỗi undefined)
          page={data?.page ?? 1}
          limit={data?.limit ?? 20}
          totalItems={data?.total ?? 0}
          
          // Events
          onPageChange={(p) => updateFilters({ page: p })}
          setLimit={(l) => updateFilters({ limit: l })}
          
          // Options
          emptyMessage="Chưa có kho hàng nào được tạo."
        />
      </div>

      {/* MODAL (Create / Edit) */}
      <WarehouseModal 
        isOpen={modalState.isOpen}
        onClose={() => setModalState(prev => ({ ...prev, isOpen: false }))}
        onSuccess={() => refetch()}
        warehouse={modalState.data}
      />
    </section>
  )
}