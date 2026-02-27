"use client"

import { useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { LuChevronLeft, LuPackage, LuBox, LuHistory } from "react-icons/lu"

// Components
import { showToast } from "@/components/common/ToastMessage"
import TabButton from "@/components/common/button/TabButton"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"

// Libs & Constants
import { queryClientParams, httpRequest, formatViCurrency } from "@/lib/server"

// --- API Service (Tách ra file service thì tốt hơn, tạm thời để đây cho gọn) ---
const getWarehouseById = async (id: string) => {
  return httpRequest(`/warehouses/${id}`, { method: "GET" })
}

const getWarehouseStocks = async (id: string) => {
  return httpRequest(`/warehouses/${id}/stocks`, { method: "GET" })
}

type TabKey = "stocks" | "history" | "info"

export default function WarehouseDetailPage() {
  const params = useParams()
  const router = useRouter()
  const warehouseId = params.id as string
  const [activeTab, setActiveTab] = useState<TabKey>("stocks")

  // 1. Query Thông tin kho
  const { data: warehouse, isLoading: isLoadingWarehouse } = useQuery({
    queryKey: ["warehouse-detail", warehouseId],
    queryFn: () => getWarehouseById(warehouseId),
    ...queryClientParams,
    enabled: !!warehouseId,
  })

  // 2. Query Danh sách tồn kho
  const { data: stocksData, isLoading: isLoadingStocks } = useQuery({
    queryKey: ["warehouse-stocks", warehouseId],
    queryFn: () => getWarehouseStocks(warehouseId),
    ...queryClientParams,
    enabled: !!warehouseId,
    staleTime: 1000 * 60, // Cache 1 phút
  })

  // 3. Cấu hình cột cho bảng Stocks
  const stockColumns: DataColumn<any>[] = useMemo(() => [
    {
      key: "productCode",
      label: "Mã SP",
      className: "w-[150px] font-medium text-blue-700",
      render: (_, row) => row.product?.code || "-"
    },
    {
      key: "productName",
      label: "Tên sản phẩm",
      className: "min-w-[250px]",
      render: (_, row) => <div className="font-medium">{row.product?.name}</div>
    },
    {
      key: "unit",
      label: "ĐVT",
      className: "w-[100px] text-center",
      render: (_, row) => row.product?.unit || "-"
    },
    {
      key: "quantity",
      label: "Tồn kho",
      className: "w-[120px] text-right",
      render: (_, row) => (
        <span className={`font-bold ${row.quantity > 0 ? "text-slate-900" : "text-red-500"}`}>
          {row.quantity}
        </span>
      )
    },
    {
        key: "price",
        label: "Đơn giá",
        className: "w-[150px] text-right text-slate-500",
        render: (_, row) => formatViCurrency(row.product?.price || 0)
    }
  ], [])

  if (isLoadingWarehouse) {
    return (
      <div className="p-content">
        <div className="text-center py-8">Đang tải dữ liệu...</div>
      </div>
    )
  }

  if (!warehouse) {
    return (
      <div className="p-content">
        <div className="text-center py-8">Không tìm thấy kho hàng</div>
      </div>
    )
  }

  return (
    <div className="w-full h-full space-y-3">
      {/* Header Section (Copy style từ ProductDetailPage) */}
      <div className="bg-white border-b border-gray-100 px-content pt-content pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <LuPackage className="text-primary" size={24} />
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Quản lý kho hàng</h1>
              <p className="text-sm text-gray-600">
                Chi tiết kho: <span className="font-medium text-slate-900">{warehouse.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push("/inventory")}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            <LuChevronLeft size={16} />
            <span>Quay lại</span>
          </button>
        </div>
      </div>

      <div className="p-content space-y-3">
        {/* Warehouse Info Section (Thay cho ProductForm) */}
        {/* Vì chưa có WarehouseForm riêng, mình hiển thị thông tin dạng Card tóm tắt */}
        <div className="bg-white p-4 rounded-lg border border-line shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                    <span className="text-slate-500 block mb-1">Mã kho</span>
                    <span className="font-semibold">{warehouse.code}</span>
                </div>
                <div>
                    <span className="text-slate-500 block mb-1">Địa chỉ</span>
                    <span className="font-medium">{warehouse.address}</span>
                </div>
                <div>
                    <span className="text-slate-500 block mb-1">Số điện thoại</span>
                    <span>{warehouse.phoneNumber || "---"}</span>
                </div>
                <div>
                    <span className="text-slate-500 block mb-1">Trạng thái</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        warehouse.status === "ACTIVE" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                    }`}>
                        {warehouse.status === "ACTIVE" ? "Hoạt động" : "Tạm dừng"}
                    </span>
                </div>
            </div>
        </div>

        {/* Tabs Section (Cấu trúc y hệt ProductDetailPage) */}
        <div className="bg-white border-t border-line mx-[-0.75rem] h-full">
          {/* Tab Buttons */}
          <div className="bg-slate-50 flex gap-0 border-b border-line px-3 pt-3">
            <TabButton
              active={activeTab === "stocks"}
              onClick={() => setActiveTab("stocks")}
              label="Danh sách tồn kho"
            />
            <TabButton
              active={activeTab === "history"}
              onClick={() => setActiveTab("history")}
              label="Lịch sử nhập xuất"
            />
            {/* Bạn có thể thêm tab Cấu hình nếu cần */}
          </div>

          {/* Tab Content */}
          <div className="p-content">
            {activeTab === "stocks" && (
                <div className="bg-white rounded-md border border-line">
                     <DataTable
                        data={stocksData?.data || []}
                        columns={stockColumns}
                        loading={isLoadingStocks}
                        page={1} limit={100} totalItems={stocksData?.data?.length || 0}
                        onPageChange={() => {}}
                        hidePagination={false} // Có thể ẩn nếu list ngắn
                        emptyMessage="Kho này chưa có sản phẩm nào."
                     />
                </div>
            )}

            {activeTab === "history" && (
              <div className="flex items-center justify-center h-[200px] text-slate-400 bg-white rounded-md border border-line border-dashed">
                <div className="text-center">
                    <LuHistory className="mx-auto mb-2 opacity-50" size={24} />
                    <p>Chức năng lịch sử nhập xuất đang phát triển</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}