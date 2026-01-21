"use client"

import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deleteBlacklistPhone, getAllBlacklistPhones } from "@/features/blacklist"
import type { BlacklistPhone, GetBlacklistPhonesParams } from "@/features/blacklist"
import type { PaginatedResult } from "@/lib/shared/types"
import { queryClientParams } from "@/lib/server"
import { formatDate } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { useTablePagination } from "@/hooks/useTablePagination"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuShieldAlert as ShieldAlert,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import BlacklistPhoneModalForm from "./components/BlacklistPhoneModalForm"

export default function BlacklistPage() {
  const handleCreate = useCallback(() => {
    setSelectedPhone(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((phone: BlacklistPhone) => {
    setSelectedPhone(phone)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback((phone: BlacklistPhone) => {
    if (confirm(`Bạn có chắc chắn muốn xóa số điện thoại ${phone.phone} khỏi blacklist?`)) {
      deleteBlacklistPhone(phone.id)
        .then(() => {
          refetch()
          setMessage([
            {
              content: `[Xóa blacklist] Số điện thoại ${phone.phone} đã được xóa khỏi blacklist thành công.`,
              type: "success",
            },
          ])
        })
        .catch((err) => {
          console.log(err)
          setMessage([
            {
              content: `[Xóa blacklist] Không thể xóa số điện thoại ${phone.phone}.`,
              type: "error",
            },
          ])
        })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedPhone(undefined)
  }, [])

  const { setHeaderSectionPage } = useManagementLayoutState()
  const [selectedPhone, setSelectedPhone] = useState<BlacklistPhone | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [search, setSearch] = useState<string | undefined>(undefined)
  const { setMessage } = useMessageToastStore()

  const filter = useMemo<GetBlacklistPhonesParams>(
    () => ({
      page,
      limit,
      search: search || undefined,
    }),
    [page, limit, search],
  )
  const { data, isLoading, refetch, isRefetching } = useQuery<
    PaginatedResult<BlacklistPhone>,
    Error
  >({
    queryKey: ["blacklist-phones", filter],
    queryFn: () => getAllBlacklistPhones(filter),
    ...queryClientParams,
  })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý Blacklist",
      subTitle: "Quản lý danh sách số điện thoại bị đưa vào blacklist",
      icon: <ShieldAlert className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
          },
        },
        {
          label: "Thêm số điện thoại",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

  return (
    <section>
      <div className="p-content">
        <div className="mb-2">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[300px]">
              <SearchInput
                className="w-full"
                placeholder="Tìm kiếm theo số điện thoại..."
                onChange={(value) => setSearch(value)}
                onSubmit={() => {
                  refetch()
                }}
                debounceDelay={300}
              />
            </div>
          </div>
        </div>
        <BlacklistPhoneTable
          phones={data?.data || []}
          total={data?.total}
          limit={limit}
          page={page}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={setPage}
          setLimit={setLimit}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selectedPhone ? "Cập nhật số điện thoại" : "Thêm số điện thoại vào blacklist"}
      >
        <BlacklistPhoneModalForm
          phone={selectedPhone}
          onClose={handleClose}
          onSuccess={() => refetch()}
        />
      </Modal>
    </section>
  )
}

interface BlacklistPhoneTableProps {
  loading: boolean
  phones: BlacklistPhone[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (phone: BlacklistPhone) => void
  onDelete: (phone: BlacklistPhone) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const BlacklistPhoneTable = React.memo(function BlacklistPhoneTable({
  phones,
  total = 0,
  page = 1,
  limit = 20,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
  setLimit,
}: BlacklistPhoneTableProps) {
  const columns: DataColumn<BlacklistPhone>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: BlacklistPhone) => (
          <div className="flex justify-center items-center gap-2">
            <button
              onClick={() => onUpdate(row)}
              tabIndex={-1}
              className="group p-2 rounded-full hover:bg-primary/10 transition"
              title="Chỉnh sửa"
            >
              <PencilLine
                size={15}
                className="text-primary group-hover:scale-110 transition-transform"
              />
            </button>
            <button
              onClick={() => onDelete(row)}
              tabIndex={-1}
              className="group p-2 rounded-full hover:bg-red-100 transition"
              title="Xoá"
            >
              <Trash2
                size={15}
                className="text-red-600 group-hover:scale-110 transition-transform"
              />
            </button>
          </div>
        ),
      },
      {
        key: "phone",
        field: "phone",
        label: "Số điện thoại",
        className: "w-[200px]",
      },
      {
        key: "creator",
        label: "Người tạo",
        className: "w-[200px]",
        render: (_: any, row: BlacklistPhone) => (
          <div>
            {row.creator ? (
              <div>
                <div className="font-medium">{row.creator.fullName}</div>
                <div className="text-[0.75rem] text-gray-500">{row.creator.username}</div>
              </div>
            ) : (
              <span className="text-gray-400 italic">Không có</span>
            )}
          </div>
        ),
      },
      {
        key: "updater",
        label: "Người cập nhật",
        className: "w-[200px]",
        render: (_: any, row: BlacklistPhone) => (
          <div>
            {row.updater ? (
              <div>
                <div className="font-medium">{row.updater.fullName}</div>
                <div className="text-[0.75rem] text-gray-500">{row.updater.username}</div>
              </div>
            ) : (
              <span className="text-gray-400 italic">Không có</span>
            )}
          </div>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[160px]",
        render: (_: any, row: BlacklistPhone) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[180px]",
        render: (_: any, row: BlacklistPhone) => (
          <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete],
  )

  return (
    <DataTable
      data={phones}
      columns={columns}
      loading={loading}
      page={page}
      limit={limit}
      totalItems={total}
      onPageChange={onChangePage}
      setLimit={setLimit}
    />
  )
})
