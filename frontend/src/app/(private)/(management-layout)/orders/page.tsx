// src/app/(management)/columns/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { getAllOrders, Order } from "@/features/orders"
import { FilterColumnRequestDto } from "@/features/table-config/dto/filter-column-request.dto"
import { ORDERS_KEY } from "@/lib/constants"
import { formatDate, formatViCurrency, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import {
  LuColumns3 as Columns3,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2
} from "react-icons/lu"
import OrderModalForm from "./components/OrderModalForm"

export default function OrdersPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { setMessage } = useMessageToastStore()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState<Order | undefined>(undefined)

  // bộ lọc
  const [filter, setFilter] = useState<FilterColumnRequestDto>({
    page: 1,
    limit: 20,
    key: undefined,
    label: undefined,
    source: undefined,
    format: undefined,
    enable: undefined,
    enableWorkflow: undefined,
  })

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [ORDERS_KEY],
    queryFn: () => getAllOrders(),
    ...queryClientParams,
  })

  const handleUpdate = useCallback((order: Order) => {
    setSelected(order)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(async (order: Order) => {
    try {
      refetch()
    } catch (e: any) {
      setMessage([{ type: "error", content: e?.message || "Xoá thất bại" }])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelected(undefined)
  }, [])

  const handleChangePage = (newPage: number) => {
    setFilter((prev) => ({ ...prev, page: newPage }))
  }

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý đơn hàng",
      subTitle: "Quản lý danh mục đơn hàng",
      icon: <Columns3 className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
          },
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage, refetch])

  return (
    <section>
      <div className="p-content">
        {/* Bộ lọc nhanh */}
        <div className="mb-3 flex gap-3 items-center flex-wrap">
          <SearchInput
            className="w-[320px]"
            placeholder="Tìm theo key hoặc label…"
            onChange={(value) => {
              // để Enter mới áp
              setFilter((prev) => ({ ...prev, key: value, label: value }))
            }}
            onSubmit={() => setFilter((prev) => ({ ...prev, page: 1 }))}
            debounceDelay={300}
          />
        </div>

        <ColumnTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={handleChangePage}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selected ? "Cập nhật cột" : "Thêm cột mới"}
      >
        <OrderModalForm
          order={selected}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => { }}
        />
      </Modal>
    </section>
  )
}

interface ColumnTableProps {
  loading: boolean
  columnsData: Order[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (order: Order) => void
  onDelete: (order: Order) => void
  onChangePage: (page: number) => void
}

const ColumnTable = React.memo(function ColumnTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
}: ColumnTableProps) {
  const columns: DataColumn<Order>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onUpdate(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<PencilLine size={16} />}
            />

            <SingleIconButton
              tabIndex={-1}
              onClick={() => onDelete(row)}
              title="Xoá"
              variant="danger"
              icon={<Trash2 size={16} />}
            />
          </div>
        ),
      },
      {
        key: "orderNumber",
        field: "orderNumber",
        label: "Key",
        className: "w-[140px] min-w-[140px] max-w-[140px] truncate",
      },
      {
        key: "creator",
        label: "Người tạo",
        className: "w-[140px] min-w-[140px] max-w-[140px] truncate",
        render: (_: any, row: Order) => {
          return (
            <div className="">
              {row.creator?.fullName}
            </div>
          )
        }
      },
      {
        key: "customer",
        label: "Khách hàng",
        className: "w-[140px] min-w-[140px] max-w-[140px] truncate",
        render: (_: any, row: Order) => (
          <div className="">
            {row.customer?.name}
          </div>
        )
      },
      {
        key: "orderStatus",
        label: "Trạng thái đơn hàng",
        className: "w-[140px] min-w-[140px] max-w-[140px] truncate",
        render: (_: any, row: Order) => {
          return (
            <div>
              {row.orderStatus}
            </div>
          )
        }
      },
      {
        key: "totalAmount",
        label: "Tổng tiền",
        className: "w-[140px] min-w-[140px] max-w-[140px] truncate",
        render: (_: any, row: Order) => {
          return (
            <div>
              {formatViCurrency(row.totalAmount)}
            </div>
          )
        }
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: Order) => <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>,
      },

      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: Order) => <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>,
      },
    ],
    [onUpdate, onDelete],
  )

  return (
    <DataTable
      data={columnsData}
      columns={columns}
      loading={loading}
      page={page}
      limit={limit}
      totalItems={total}
      onPageChange={onChangePage}
    />
  )
})
