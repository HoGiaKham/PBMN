"use client"

import { useMemo, useState } from "react"
import { useOrdersQuery, type Order, type GetAllOrdersParams } from "@/features/orders"
import { OrderStatus } from "@/lib/shared/enums"
import { formatDate, formatViCurrency } from "@/lib/server"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import Button from "@/components/common/button/Button"
import Badge from "@/components/common/Badge"
import ReturnOrderModal from "./ReturnOrderModal"
import { LuUndo2 } from "react-icons/lu"
import PageHeader from "@/components/common/PageHeader"

export default function ReturnOrdersPage() {
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false)

  const queryParams: GetAllOrdersParams = useMemo(() => ({
    page,
    limit,
    status: OrderStatus.RETURNED
  }), [page, limit])

  const { data, isLoading, refetch } = useOrdersQuery(queryParams)

  const columns: DataColumn<Order>[] = useMemo(() => [
    {
      key: "orderNumber",
      label: "Mã đơn hàng",
      render: (_, row) => <span className="font-medium text-primary">#{row.orderNumber}</span>,
    },
    {
      key: "customer",
      label: "Khách hàng",
      render: (_, row) => (
        <div>
          <div className="font-medium text-sm">{row.customer?.name || "Khách lẻ"}</div>
          <div className="text-xs text-gray-500">{row.customer?.phones?.[0]?.national || "-"}</div>
        </div>
      ),
    },
    {
      key: "totalAmount",
      label: "Tổng tiền",
      render: (_, row) => <div className="font-semibold text-left">{formatViCurrency(row.totalAmount)}</div>,
    },
    {
      key: "status",
      label: "Trạng thái",
      render: (_, row) => (
        <Badge colorClasses="bg-red-50 text-red-700 ring-1 ring-red-200">
          Hoàn hàng
        </Badge>
      ),
    },
    {
      key: "date",
      label: "Ngày tạo",
      render: (_, row) => <div className="text-sm">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>,
    },
    {
      key: "actions",
      label: "Hành động",
      className: "text-center w-[140px]",
      render: (_, row) => (
        <div className="flex justify-center">
          <Button 
            size="sm" 
            variant="outline"
            className="flex items-center gap-2 border-primary text-primary hover:bg-primary-50"
            onClick={() => {
              setSelectedOrder(row)
              setIsReturnModalOpen(true)
            }}
          >
            <LuUndo2 size={16} />
            <span>Nhập kho</span>
          </Button>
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
            data={data?.data || []}
            columns={columns}
            loading={isLoading}
            totalItems={data?.total || 0}
            page={page}
            limit={limit}
            onPageChange={setPage}
            size="default"
            />
        </div>
      </div>

      {/* --- MODAL --- */}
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