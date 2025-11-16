"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import StatusBadge from "@/components/common/StatusBadge"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import {
  TelesalesTaskStatus,
  GetTelesalesTaskStatusDto,
  CreateTelesalesTaskStatusDto,
  UpdateTelesalesTaskStatusDto,
} from "@/features/telesales/types"
import {
  createTelesalesTaskStatus,
  updateTelesalesTaskStatus,
  deleteTelesalesTaskStatus,
} from "@/features/telesales/services/telesales-task-status.service"
import { useTelesalesTaskStatusesQuery } from "@/hooks/queries/useTelesalesTaskStatusQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import { useQueryClient } from "@tanstack/react-query"
import { TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import {
  LuCirclePlus as CirclePlus,
  LuTrash2 as Trash2,
  LuSettings as Settings,
  LuCheck as Check,
  LuX as X,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"

type EditingRow = {
  id: string | "new"
  data: Partial<CreateTelesalesTaskStatusDto>
}

export default function TaskStatusTab() {
  const queryClient = useQueryClient()
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [filter, setFilter] = useState<GetTelesalesTaskStatusDto>({
    page,
    limit,
    isActive: undefined,
  })
  const { data, isLoading, refetch, isRefetching } = useTelesalesTaskStatusesQuery(filter)
  const { setMessage } = useMessageToastStore()
  const [editingRow, setEditingRow] = useState<EditingRow | null>(null)

  useEffect(() => {
    setFilter((prev) => ({ ...prev, page, limit }))
  }, [page, limit])

  const handleAddNew = useCallback(() => {
    setEditingRow({
      id: "new",
      data: {
        label: "",
        description: "",
        orderIndex: 0,
        isActive: true,
      },
    })
  }, [])

  const handleEdit = useCallback((status: TelesalesTaskStatus) => {
    setEditingRow({
      id: status.id,
      data: {
        label: status.label,
        description: status.description || "",
        orderIndex: status.orderIndex,
        isActive: status.isActive,
      },
    })
  }, [])

  const handleCancelEdit = useCallback(() => {
    setEditingRow(null)
  }, [])

  const handleSave = useCallback(
    async (row: EditingRow) => {
      try {
        if (row.id === "new") {
          const createDto: CreateTelesalesTaskStatusDto = {
            label: row.data.label || "",
            description: row.data.description,
            orderIndex: row.data.orderIndex ?? 0,
            isActive: row.data.isActive ?? true,
          }
          await createTelesalesTaskStatus(createDto)
          setMessage([
            {
              content: `[Tạo trạng thái] Trạng thái ${createDto.label} đã được tạo thành công.`,
              type: "success",
            },
          ])
        } else {
          const updateDto: UpdateTelesalesTaskStatusDto = {
            label: row.data.label,
            description: row.data.description,
            orderIndex: row.data.orderIndex,
            isActive: row.data.isActive,
          }
          await updateTelesalesTaskStatus(row.id, updateDto)
          setMessage([
            {
              content: `[Cập nhật trạng thái] Trạng thái đã được cập nhật thành công.`,
              type: "success",
            },
          ])
        }
        queryClient.invalidateQueries({ queryKey: [TELESALES_TASK_STATUS_KEY] })
        refetch()
        setEditingRow(null)
      } catch (err: any) {
        setMessage([
          {
            content: `[${row.id === "new" ? "Tạo" : "Cập nhật"} trạng thái] ${err?.message || "Thất bại"}`,
            type: "error",
          },
        ])
      }
    },
    [queryClient, refetch, setMessage],
  )

  const handleDelete = useCallback(
    async (status: TelesalesTaskStatus) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa trạng thái "${status.label}"?`)) {
        return
      }

      try {
        const res = await deleteTelesalesTaskStatus(status.id)
        if (res.success) {
          queryClient.invalidateQueries({ queryKey: [TELESALES_TASK_STATUS_KEY] })
          refetch()
          setMessage([
            {
              content: `[Xóa trạng thái] Trạng thái ${status.label} đã bị xóa thành công.`,
              type: "success",
            },
          ])
        } else {
          setMessage([
            {
              content: `[Xóa trạng thái] Xóa thất bại.`,
              type: "error",
            },
          ])
        }
      } catch (err: any) {
        setMessage([
          {
            content: `[Xóa trạng thái] ${err?.message || "Xóa thất bại"}`,
            type: "error",
          },
        ])
      }
    },
    [queryClient, refetch, setMessage],
  )

  const handleFieldChange = useCallback(
    (field: keyof CreateTelesalesTaskStatusDto, value: any) => {
      if (!editingRow) return
      setEditingRow({
        ...editingRow,
        data: {
          ...editingRow.data,
          [field]: value,
        },
      })
    },
    [editingRow],
  )

  // Prepare data with new row if editing
  const tableData = useMemo(() => {
    const statuses = data?.data || []
    if (editingRow?.id === "new") {
      // Add new row at the beginning
      return [
        {
          id: "new",
          code: "",
          label: editingRow.data.label || "",
          description: editingRow.data.description || "",
          orderIndex: editingRow.data.orderIndex ?? 0,
          isActive: editingRow.data.isActive ?? true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as TelesalesTaskStatus,
        ...statuses,
      ]
    }
    return statuses
  }, [data?.data, editingRow])

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-base font-bold text-slate-800">Trạng thái công việc</h1>
          <p className="text-[0.8rem] text-slate-500 mt-1">
            Quản lý các trạng thái cho công việc telesale
          </p>
        </div>
        <button
          onClick={handleAddNew}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!!editingRow}
        >
          <CirclePlus size={16} />
          <span>Thêm mới</span>
        </button>
      </div>

      {/* Search */}
      <div>
        <SearchInput
          className="w-[400px]"
          placeholder="Tìm kiếm trạng thái..."
          onChange={() => {}}
          onSubmit={() => {
            refetch()
          }}
          debounceDelay={300}
        />
      </div>

      {/* Table */}
      <StatusTable
        statuses={tableData}
        total={data?.total}
        limit={limit}
        page={page}
        loading={isLoading || isRefetching}
        editingRow={editingRow}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onSave={handleSave}
        onCancel={handleCancelEdit}
        onFieldChange={handleFieldChange}
        onChangePage={setPage}
        setLimit={setLimit}
      />
    </div>
  )
}

interface StatusTableProps {
  loading: boolean
  statuses: TelesalesTaskStatus[]
  total?: number
  page?: number
  limit?: number
  editingRow: EditingRow | null
  onEdit: (status: TelesalesTaskStatus) => void
  onDelete: (status: TelesalesTaskStatus) => void
  onSave: (row: EditingRow) => void
  onCancel: () => void
  onFieldChange: (field: keyof CreateTelesalesTaskStatusDto, value: any) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const StatusTable = React.memo(function StatusTable({
  statuses,
  total = 0,
  page = 1,
  limit = 20,
  loading,
  editingRow,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  onFieldChange,
  onChangePage,
  setLimit,
}: StatusTableProps) {
  const columns: DataColumn<TelesalesTaskStatus>[] = useMemo(
    () => {
      const isEditing = (id: string) => editingRow?.id === id
      const isNewRow = (id: string) => id === "new"

      return [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: TelesalesTaskStatus) => {
          const isEditable = isEditing(row.id)
          const isNew = isNewRow(row.id)

          if (isNew || isEditable) {
            return (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => editingRow && onSave(editingRow)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-green-100 transition"
                  title="Lưu"
                >
                  <Check size={16} className="text-green-600" />
                </button>
                <button
                  onClick={onCancel}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-100 transition"
                  title="Hủy"
                >
                  <X size={16} className="text-red-600" />
                </button>
              </div>
            )
          }

          return (
            <div className="flex justify-center items-center gap-2">
              <button
                onClick={() => onEdit(row)}
                tabIndex={-1}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-primary/10 transition group"
                title="Chỉnh sửa"
              >
                <Settings
                  size={15}
                  className="text-primary group-hover:scale-110 transition-transform"
                />
              </button>
              <button
                onClick={() => onDelete(row)}
                tabIndex={-1}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-100 transition group"
                title="Xoá"
              >
                <Trash2
                  size={15}
                  className="text-red-600 group-hover:scale-110 transition-transform"
                />
              </button>
            </div>
          )
        },
      },
      {
        key: "code",
        field: "code",
        label: "Mã trạng thái",
        className: "w-[150px]",
        render: (value: string, row: TelesalesTaskStatus) => {
          if (isNewRow(row.id)) {
            return <div className="text-gray-400 text-xs italic">Tự động</div>
          }
          return <div className="font-medium text-gray-600">{value}</div>
        },
      },
      {
        key: "label",
        field: "label",
        label: "Tên hiển thị",
        className: "w-[200px]",
        render: (value: string, row: TelesalesTaskStatus) => {
          const isEditable = isEditing(row.id)
          const isNew = isNewRow(row.id)
          const rowData = (isEditable || isNew) && editingRow ? editingRow.data : null

          if (isEditable || isNew) {
            return (
              <input
                type="text"
                value={rowData?.label || ""}
                onChange={(e) => onFieldChange("label", e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Tên hiển thị"
              />
            )
          }
          return <div className="font-medium">{value}</div>
        },
      },
      {
        key: "description",
        field: "description",
        label: "Mô tả",
        className: "w-[250px]",
        render: (value: string, row: TelesalesTaskStatus) => {
          const isEditable = isEditing(row.id)
          const isNew = isNewRow(row.id)
          const rowData = (isEditable || isNew) && editingRow ? editingRow.data : null

          if (isEditable || isNew) {
            return (
              <input
                type="text"
                value={rowData?.description || ""}
                onChange={(e) => onFieldChange("description", e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Mô tả"
              />
            )
          }
          return <div className="truncate">{value || "-"}</div>
        },
      },
      {
        key: "orderIndex",
        field: "orderIndex",
        label: "Thứ tự",
        className: "w-[100px] text-center",
        render: (value: number, row: TelesalesTaskStatus) => {
          const isEditable = isEditing(row.id)
          const isNew = isNewRow(row.id)
          const rowData = (isEditable || isNew) && editingRow ? editingRow.data : null

          if (isEditable || isNew) {
            return (
              <input
                type="number"
                value={rowData?.orderIndex ?? 0}
                onChange={(e) => onFieldChange("orderIndex", parseInt(e.target.value) || 0)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary text-center"
              />
            )
          }
          return <div>{value}</div>
        },
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        className: "w-[120px]",
        render: (value: boolean, row: TelesalesTaskStatus) => {
          const isEditable = isEditing(row.id)
          const isNew = isNewRow(row.id)
          const rowData = (isEditable || isNew) && editingRow ? editingRow.data : null

          if (isEditable || isNew) {
            return (
              <select
                value={rowData?.isActive ? "true" : "false"}
                onChange={(e) => onFieldChange("isActive", e.target.value === "true")}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="true">Kích hoạt</option>
                <option value="false">Tắt</option>
              </select>
            )
          }
          return <StatusBadge variant={value ? "active" : "inactive"} />
        },
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[160px]",
        render: (value: Date | string, row: TelesalesTaskStatus) => {
          if (isNewRow(row.id)) {
            return <div className="text-gray-400 text-xs">-</div>
          }
          return <div className="text-gray-600">{formatDate(value, "HH:mm dd/MM/yyyy")}</div>
        },
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[180px]",
        render: (value: Date | string, row: TelesalesTaskStatus) => {
          if (isNewRow(row.id)) {
            return <div className="text-gray-400 text-xs">-</div>
          }
          return <div className="text-gray-600">{formatDate(value, "HH:mm dd/MM/yyyy")}</div>
        },
      },
    ]
    },
    [editingRow, onEdit, onDelete, onSave, onCancel, onFieldChange],
  )

  return (
    <div className="bg-white rounded-md border border-line p-content">
      <DataTable
        data={statuses}
        columns={columns}
        loading={loading}
        page={page}
        limit={limit}
        totalItems={total}
        onPageChange={onChangePage}
        setLimit={setLimit}
      />
    </div>
  )
})
