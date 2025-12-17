"use client"

import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deleteLadiPage, approveLadiPage } from "@/features/ladi-page"
import type { LadiPage } from "@/features/ladi-page"
import { useLadiPagesQuery } from "@/hooks/queries/useLadiPagesQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuLink as LinkIcon,
  LuCheck as Check,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import LadiPageModalForm from "./components/LadiPageModalForm"
import clsx from "clsx"

export default function LadiPagePage() {
  const handleCreate = useCallback(() => {
    setSelectedPage(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((page: LadiPage) => {
    setSelectedPage(page)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback((page: LadiPage) => {
    if (confirm(`Bạn có chắc chắn muốn xóa Ladi Page ${page.name || page.link}?`)) {
      deleteLadiPage(page.id)
        .then(() => {
          refetch()
          setMessage([
            {
              content: `[Xóa Ladi Page] ${page.name || page.link} đã được xóa thành công.`,
              type: "success",
            },
          ])
        })
        .catch((err) => {
          console.log(err)
          setMessage([
            {
              content: `[Xóa Ladi Page] Không thể xóa ${page.name || page.link}.`,
              type: "error",
            },
          ])
        })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleApprove = useCallback((page: LadiPage) => {
    if (confirm(`Bạn có chắc chắn muốn phê duyệt Ladi Page ${page.name || page.link}?`)) {
      approveLadiPage(page.id)
        .then(() => {
          refetch()
          setMessage([
            {
              content: `[Phê duyệt] ${page.name || page.link} đã được phê duyệt thành công.`,
              type: "success",
            },
          ])
        })
        .catch((err) => {
          console.log(err)
          setMessage([
            {
              content: `[Phê duyệt] Không thể phê duyệt ${page.name || page.link}.`,
              type: "error",
            },
          ])
        })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedPage(undefined)
  }, [])

  const { setHeaderSectionPage } = useManagementLayoutState()
  const [selectedPage, setSelectedPage] = useState<LadiPage | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [search, setSearch] = useState<string | undefined>(undefined)
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | null>(null)
  const [approvedFilter, setApprovedFilter] = useState<boolean | null>(null)
  const [needApproveFilter, setNeedApproveFilter] = useState<boolean | null>(null)
  const { setMessage } = useMessageToastStore()

  const filter = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      isActive: isActiveFilter !== null ? isActiveFilter : undefined,
      approved: approvedFilter !== null ? approvedFilter : undefined,
      needApprove: needApproveFilter !== null ? needApproveFilter : undefined,
    }),
    [page, limit, search, isActiveFilter, approvedFilter, needApproveFilter],
  )
  const { data, isLoading, refetch, isRefetching } = useLadiPagesQuery(filter)

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý Ladi Page",
      subTitle: "Quản lý các trang Ladi Page",
      icon: <LinkIcon className="text-primary" />,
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
          label: "Thêm Ladi Page",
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
                placeholder="Tìm kiếm theo link, tên, mô tả..."
                onChange={(value) => setSearch(value)}
                onSubmit={() => {
                  refetch()
                }}
                debounceDelay={300}
              />
            </div>
            <div className="w-[180px]">
              <DefaultSelectDropdown<{ value: boolean; label: string }>
                options={[
                  { value: true, label: "Đang hoạt động" },
                  { value: false, label: "Tạm dừng" },
                ]}
                value={isActiveFilter}
                onChange={(opt) => {
                  setIsActiveFilter(opt?.value ?? null)
                  setPage(1)
                }}
                getValue={(opt) => opt.value}
                getLabel={(opt) => opt.label}
                placeholder="Tất cả trạng thái"
                allowClear
                clearLabel="Tất cả"
                className="w-full"
              />
            </div>
            <div className="w-[180px]">
              <DefaultSelectDropdown<{ value: boolean; label: string }>
                options={[
                  { value: true, label: "Đã duyệt" },
                  { value: false, label: "Chờ duyệt" },
                ]}
                value={approvedFilter}
                onChange={(opt) => {
                  setApprovedFilter(opt?.value ?? null)
                  setPage(1)
                }}
                getValue={(opt) => opt.value}
                getLabel={(opt) => opt.label}
                placeholder="Tất cả phê duyệt"
                allowClear
                clearLabel="Tất cả"
                className="w-full"
              />
            </div>
            <div className="w-[180px]">
              <DefaultSelectDropdown<{ value: boolean; label: string }>
                options={[
                  { value: true, label: "Cần duyệt" },
                  { value: false, label: "Không cần" },
                ]}
                value={needApproveFilter}
                onChange={(opt) => {
                  setNeedApproveFilter(opt?.value ?? null)
                  setPage(1)
                }}
                getValue={(opt) => opt.value}
                getLabel={(opt) => opt.label}
                placeholder="Tất cả"
                allowClear
                clearLabel="Tất cả"
                className="w-full"
              />
            </div>
          </div>
        </div>
        <LadiPageTable
          pages={data?.data || []}
          total={data?.total}
          limit={limit}
          page={page}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onApprove={handleApprove}
          onChangePage={setPage}
          setLimit={setLimit}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selectedPage ? "Cập nhật Ladi Page" : "Thêm Ladi Page mới"}
      >
        <LadiPageModalForm
          page={selectedPage}
          onClose={handleClose}
          onSuccess={() => refetch()}
        />
      </Modal>
    </section>
  )
}

interface LadiPageTableProps {
  loading: boolean
  pages: LadiPage[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (page: LadiPage) => void
  onDelete: (page: LadiPage) => void
  onApprove: (page: LadiPage) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const LadiPageTable = React.memo(function LadiPageTable({
  pages,
  total = 0,
  page = 1,
  limit = 20,
  loading,
  onUpdate,
  onDelete,
  onApprove,
  onChangePage,
  setLimit,
}: LadiPageTableProps) {
  const columns: DataColumn<LadiPage>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[140px] text-center",
        render: (_: any, row: LadiPage) => (
          <div className="flex justify-center items-center gap-2">
            {row.needApprove && (
              <button
                onClick={() => onApprove(row)}
                tabIndex={-1}
                className="group p-2 rounded-full hover:bg-blue-100 transition"
                title="Phê duyệt"
              >
                <Check
                  size={15}
                  className="text-blue-600 group-hover:scale-110 transition-transform"
                />
              </button>
            )}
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
        key: "link",
        field: "link",
        label: "Link",
        className: "min-w-[300px]",
        render: (_: any, row: LadiPage) => (
          <a
            href={row.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline flex items-center gap-1"
          >
            <span className="truncate">{row.link}</span>
            <LinkIcon size={14} />
          </a>
        ),
      },
      {
        key: "name",
        field: "name",
        label: "Tên trang",
        className: "w-[200px]",
        render: (_: any, row: LadiPage) => (
          <div>{row.name || <span className="text-gray-400 italic">Không có</span>}</div>
        ),
      },
      {
        key: "flowId",
        field: "flowId",
        label: "Flow ID",
        className: "w-[200px]",
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        className: "w-[120px]",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "approved",
        field: "approved",
        label: "Phê duyệt",
        className: "w-[120px]",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "needApprove",
        field: "needApprove",
        label: "Cần duyệt",
        className: "w-[120px]",
        render: (value: boolean) => (
          <span
            className={clsx(
              "text-[0.75rem] px-2 py-0.5 rounded-full font-medium",
              value
                ? "bg-red-50 text-red-700"
                : "bg-gray-50 text-gray-600",
            )}
          >
            {value ? "Có" : "Không"}
          </span>
        ),
      },
      {
        key: "approveDate",
        field: "approveDate",
        label: "Ngày duyệt",
        className: "w-[160px]",
        render: (_: any, row: LadiPage) => (
          <div>
            {row.approveDate ? (
              formatDate(row.approveDate, "HH:mm dd/MM/yyyy")
            ) : (
              <span className="text-gray-400 italic">Chưa có</span>
            )}
          </div>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[160px]",
        render: (_: any, row: LadiPage) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete, onApprove],
  )

  return (
    <DataTable
      data={pages}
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

