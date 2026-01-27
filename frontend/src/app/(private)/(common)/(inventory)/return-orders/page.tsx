"use client"

import { useMemo, useState } from "react"
import { useOrdersQuery, type GetAllOrdersParams } from "@/features/orders"
import { OrderStatus } from "@/lib/shared/enums"
import { formatDate, formatViCurrency } from "@/lib/server"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import Button from "@/components/common/button/Button"
import Badge from "@/components/common/Badge"
import ReturnOrderModal from "./ReturnOrderModal"
import { LuUndo2 } from "react-icons/lu"
import PageHeader from "@/components/common/PageHeader"

// --- MOCK DATA ---
const MOCK_ORDERS = [
  {
    id: "1",
    orderNumber: "2005",
    customer: { name: "Hoàng Văn Em", phones: [{ national: "0901000005" }] },
    totalAmount: 600000,
    status: OrderStatus.RETURNED,
    createdAt: "2026-01-22T10:18:00.000Z",
    creator: { name: "Nguyễn Văn Admin" },
    isRestocked: false, 
  },
  {
    id: "2",
    orderNumber: "2004",
    customer: { name: "Phạm Thị Dung", phones: [{ national: "0901000004" }] },
    totalAmount: 350000,
    status: OrderStatus.RETURNED,
    createdAt: "2026-01-21T09:30:00.000Z",
    creator: { name: "Lê Thị Sale" },
    isRestocked: false,
  },
  {
    id: "3",
    orderNumber: "2003",
    customer: { name: "Lê Văn Cường", phones: [{ national: "0901000003" }] },
    totalAmount: 850000,
    status: OrderStatus.RETURNED,
    createdAt: "2026-01-20T14:15:00.000Z",
    creator: { name: "Trần Văn Kho" },
    isRestocked: true,
  },
  {
    id: "4",
    orderNumber: "2002",
    customer: { name: "Trần Thị Bích", phones: [{ national: "0901000002" }] },
    totalAmount: 900000,
    status: OrderStatus.RETURNED,
    createdAt: "2026-01-19T08:00:00.000Z",
    creator: { name: "Nguyễn Văn Admin" },
    isRestocked: true,
  },
]

export default function ReturnOrdersPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null)
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false)

  const queryParams: GetAllOrdersParams = useMemo(() => ({
    page,
    limit,
    status: OrderStatus.RETURNED
  }), [page, limit])

  const { isLoading, refetch } = useOrdersQuery(queryParams)

  const columns: DataColumn<any>[] = useMemo(() => [
    {
      key: "orderNumber",
      label: "Mã đơn hàng",
      render: (_, row) => <span className="font-bold text-primary hover:underline cursor-pointer">#{row.orderNumber}</span>,
    },
    {
      key: "customer",
      label: "Khách hàng",
      render: (_, row) => (
        <div>
          <div className="font-medium text-sm text-gray-900">{row.customer?.name || "Khách lẻ"}</div>
          <div className="text-xs text-gray-500">{row.customer?.phones?.[0]?.national || "-"}</div>
        </div>
      ),
    },
    {
        key: "creator",
        label: "Người tạo đơn",
        render: (_, row) => (
          <div className="flex items-center gap-2 text-sm text-gray-700">
               <span>{row.creator?.name || "---"}</span>
          </div>
        ),
    },
    {
      key: "totalAmount",
      label: "Tổng tiền",
      render: (_, row) => <div className="font-semibold text-gray-900 text-left">{formatViCurrency(row.totalAmount)}</div>,
    },
    {
      key: "status",
      label: "Trạng thái",
      render: (_, row) => {
        if (row.isRestocked) {
            return (
                <Badge colorClasses="bg-green-50 text-green-700 ring-1 ring-green-200">
                   <div className="flex items-center gap-1.5 px-1">
                     <span className="font-medium">Đã nhập kho</span>
                   </div>
                </Badge>
            )
        }
        return (
            <Badge colorClasses="bg-orange-50 text-orange-700 ring-1 ring-orange-200">
               <span className="font-medium px-1">Chờ nhập kho</span>
            </Badge>
        )
      },
    },
    {
      key: "date",
      label: "Ngày tạo đơn",
      render: (_, row) => (
        <div className="flex flex-col">
            <span className="text-sm font-semibold text-gray-800">
                {formatDate(row.createdAt, "HH:mm")}
            </span>
            <span className="text-xs text-gray-500 flex items-center gap-1">
                {formatDate(row.createdAt, "dd/MM/yyyy")}
            </span>
        </div>
      ),
    },
    {
      key: "actions",
      label: "Hành động",
      className: "text-center w-[120px]",
      render: (_, row) => (
        <div className="flex justify-center">
          {!row.isRestocked ? (
              <Button 
                size="sm" 
                variant="outline"
                className="flex items-center gap-2 border-primary text-primary hover:bg-primary-50 h-8 px-3 shadow-sm"
                onClick={() => {
                  setSelectedOrder(row)
                  setIsReturnModalOpen(true)
                }}
              >
                <LuUndo2 size={14} />
                <span className="text-xs font-medium">Nhập kho</span>
              </Button>
          ) : (
              <span className="text-xs text-gray-400 italic bg-gray-50 px-2 py-1 rounded">Hoàn tất</span>
          )}
        </div>
      ),
    },
  ], [])

  return (
    <section className="pb-20">
      <PageHeader 
        title="Quản lý đơn hoàn"
        subTitle="Danh sách các đơn hàng khách trả lại hoặc giao thất bại"
        icon={<LuUndo2 className="text-primary" size={24} />}
      />

      <div className="p-content mt-4">
        <div className="bg-white rounded-lg shadow-sm border border-line">
            <DataTable
                data={MOCK_ORDERS} 
                columns={columns}
                loading={false}
                totalItems={MOCK_ORDERS.length}
                page={page}
                limit={limit}
                onPageChange={setPage}
                size="default"
            />
        </div>
      </div>

      <ReturnOrderModal
        isOpen={isReturnModalOpen}
        order={selectedOrder}
        onClose={() => {
          setIsReturnModalOpen(false)
          refetch()
        }}
      />
    </section>
  )
}