"use client"

import React, { useCallback, useMemo, useState } from "react"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { useTablePagination } from "@/hooks/useTablePagination"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import {
  CreateTelesalesTaskActionDto,
  TelesalesTaskAction,
  UpdateTelesalesTaskActionDto,
} from "@/features/telesales/types"
import {
  createTelesalesTaskAction,
  deleteTelesalesTaskAction,
  getTelesalesTaskActions,
  updateTelesalesTaskAction,
} from "@/features/telesales/services/telesales-task-action.service"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { TELESALES_TASK_ACTION_KEY } from "@/lib/constants/query-key"
import {
  LuTrash2 as Trash2,
  LuSettings as Settings,
  LuCheck as Check,
  LuX as X,
} from "react-icons/lu"
import { IoAddCircle } from "react-icons/io5"
import StatusBadge from "@/components/common/StatusBadge"
import { formatDate, queryClientParams } from "@/lib/server"
import SearchInput from "@/components/common/form/SearchInput"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { FaPlus } from "react-icons/fa"

type EditingRow = {
  id: string | "new"
  data: Partial<CreateTelesalesTaskActionDto>
}

export default function TaskActionTab() {
  const queryClient = useQueryClient()
  const { page, limit, setPage, setLimit } = useTablePagination(1, 100)
  const { data, isLoading, refetch } = useQuery({
    queryKey: [TELESALES_TASK_ACTION_KEY, page, limit],
    queryFn: () => getTelesalesTaskActions({ page, limit }),
    ...queryClientParams,
  })
  const { setMessage } = useMessageToastStore()
  const [editingRow, setEditingRow] = useState<EditingRow | null>(null)

  const actions = useMemo(() => data?.data ?? [], [data?.data])
  const total = data?.total ?? 0

  const handleAddNew = useCallback(() => {
    setEditingRow({
      id: "new",
      data: {
        label: "",
        description: "",
        isActive: true,
      },
    })
  }, [])

  const handleEdit = useCallback((action: TelesalesTaskAction) => {
    setEditingRow({
      id: action.id,
      data: {
        code: action.code,
        label: action.label,
        description: action.description || "",
        isActive: action.isActive,
      },
    })
  }, [])

  const handleCancel = useCallback(() => setEditingRow(null), [])

  const handleSave = useCallback(
    async (row: EditingRow) => {
      try {
        if (!row.data.label?.trim()) {
          throw new Error("Vui lòng nhập tên hành động")
        }

        if (row.id === "new") {
          const payload: CreateTelesalesTaskActionDto = {
            label: row.data.label.trim(),
            description: row.data.description,
            isActive: row.data.isActive ?? true,
          }
          await createTelesalesTaskAction(payload)
          setMessage([
            {
              type: "success",
              content: "Đã tạo hành động mới",
            },
          ])
        } else {
          const payload: UpdateTelesalesTaskActionDto = {
            code: row.data.code?.trim(),
            label: row.data.label?.trim(),
            description: row.data.description,
            isActive: row.data.isActive,
          }
          await updateTelesalesTaskAction(row.id, payload)
          setMessage([
            {
              type: "success",
              content: "Đã cập nhật hành động",
            },
          ])
        }

        queryClient.invalidateQueries({ queryKey: [TELESALES_TASK_ACTION_KEY] })
        refetch()
        setEditingRow(null)
      } catch (err: any) {
        setMessage([
          {
            type: "error",
            content: err?.message || "Không thể lưu hành động",
          },
        ])
      }
    },
    [queryClient, refetch, setMessage],
  )

  const handleDelete = useCallback(
    async (action: TelesalesTaskAction) => {
      if (!confirm(`Xóa hành động "${action.label}"?`)) {
        return
      }
      try {
        await deleteTelesalesTaskAction(action.id)
        queryClient.invalidateQueries({ queryKey: [TELESALES_TASK_ACTION_KEY] })
        refetch()
        setMessage([
          {
            type: "success",
            content: "Đã xoá hành động",
          },
        ])
      } catch (err: any) {
        setMessage([
          {
            type: "error",
            content: err?.message || "Không thể xoá hành động",
          },
        ])
      }
    },
    [queryClient, refetch, setMessage],
  )

  const handleFieldChange = useCallback(
    (field: keyof CreateTelesalesTaskActionDto, value: any) => {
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

  const tableData = useMemo(() => {
    if (!editingRow) return actions
    if (editingRow.id !== "new") return actions
    return [
      {
        id: "new",
        code: "", // Sẽ được tự động generate từ backend
        label: editingRow.data.label || "",
        description: editingRow.data.description || "",
        isActive: editingRow.data.isActive ?? true,
        metadata: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as TelesalesTaskAction,
      ...actions,
    ]
  }, [actions, editingRow])

  const columns: DataColumn<TelesalesTaskAction>[] = useMemo(() => {
    const isEditing = (id: string) => editingRow?.id === id
    const isNewRow = (id: string) => id === "new"

    return [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: TelesalesTaskAction) => {
          const editing = isEditing(row.id) || isNewRow(row.id)
          if (editing) {
            return (
              <div className="flex justify-center items-center gap-2">
                <button
                  onClick={() => editingRow && handleSave(editingRow)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-green-100"
                  title="Lưu"
                >
                  <Check size={16} className="text-green-600" />
                </button>
                <button
                  onClick={handleCancel}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-100"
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
                onClick={() => handleEdit(row)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-primary/10"
                title="Chỉnh sửa"
              >
                <Settings size={15} className="text-primary" />
              </button>
              <button
                onClick={() => handleDelete(row)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-red-100"
                title="Xoá"
              >
                <Trash2 size={15} className="text-red-600" />
              </button>
            </div>
          )
        },
      },
      {
        key: "code",
        field: "code",
        label: "Mã hành động",
        className: "w-[160px]",
        render: (value: string, row: TelesalesTaskAction) => {
          if (isNewRow(row.id)) {
            return <div className="text-gray-400 text-xs italic truncate">Tự động</div>
          }
          return <div className="font-medium text-gray-600 truncate">{value}</div>
        },
      },
      {
        key: "label",
        field: "label",
        label: "Tên hiển thị",
        className: "w-[220px]",
        render: (value: string, row: TelesalesTaskAction) => {
          const editing = isEditing(row.id) || isNewRow(row.id)
          const rowData = editing && editingRow ? editingRow.data : null
          if (editing) {
            return (
              <input
                type="text"
                value={rowData?.label || ""}
                onChange={(e) => handleFieldChange("label", e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Tên hành động"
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
        className: "w-[260px]",
        render: (value: string, row: TelesalesTaskAction) => {
          const editing = isEditing(row.id) || isNewRow(row.id)
          const rowData = editing && editingRow ? editingRow.data : null
          if (editing) {
            return (
              <input
                type="text"
                value={rowData?.description || ""}
                onChange={(e) => handleFieldChange("description", e.target.value)}
                className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="Mô tả"
              />
            )
          }
          return <div className="truncate text-sm text-gray-600">{value || "-"}</div>
        },
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        className: "w-[140px]",
        render: (value: boolean, row: TelesalesTaskAction) => {
          const editing = isEditing(row.id) || isNewRow(row.id)
          const rowData = editing && editingRow ? editingRow.data : null
          if (editing) {
            return (
              <div className="flex items-center justify-center">
                <ToggleSwitch
                  checked={rowData?.isActive ?? true}
                  onChange={(checked) => handleFieldChange("isActive", checked)}
                />
              </div>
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
        render: (value: Date | string, row: TelesalesTaskAction) => {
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
        render: (value: Date | string, row: TelesalesTaskAction) => {
          if (isNewRow(row.id)) {
            return <div className="text-gray-400 text-xs">-</div>
          }
          return <div className="text-gray-600">{formatDate(value, "HH:mm dd/MM/yyyy")}</div>
        },
      },
    ]
  }, [editingRow, handleCancel, handleDelete, handleEdit, handleFieldChange, handleSave])

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div className="space-y-3">
        <div>
          <h1 className="text-sm font-bold text-slate-800">Hành động xử lý</h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý các action được sử dụng trong các activity của workflow.
          </p>
        </div>
        <div className="flex items-end justify-between gap-2">
          <SearchInput
            className="w-[500px]"
            placeholder="Tìm kiếm hành động..."
            onChange={() => { }}
            onSubmit={() => {
              refetch()
            }}
            debounceDelay={300}
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={handleAddNew}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-white bg-primary hover:bg-primary/90 active:bg-primary/95 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <FaPlus size={13} />
            <span>Thêm mới</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-line rounded-md p-3">
        <DataTable
          data={tableData}
          columns={columns}
          loading={isLoading}
          totalItems={total}
          page={page}
          limit={limit}
          onPageChange={setPage}
          setLimit={setLimit}
          emptyMessage="Chưa có hành động nào."
        />
      </div>
    </div>
  )
}


