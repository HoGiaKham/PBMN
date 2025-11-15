"use client"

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
import { formatDate, formatNumber } from "@/lib/server"
import { useQueryClient } from "@tanstack/react-query"
import { TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import {
  LuCirclePlus as CirclePlus,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuSettings as Settings,
  LuCheck as Check,
  LuX as X,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import DataTablePagination from "@/components/common/data-table/DataTablePagination"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import clsx from "clsx"

type EditingRow = {
  id: string | "new"
  data: Partial<CreateTelesalesTaskStatusDto>
}

export default function TelesaleWorkflowPage() {
  const queryClient = useQueryClient()
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const [searchText, setSearchText] = useState<string | undefined>(undefined)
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
        label: "", // Chỉ nhập label, code sẽ tự động generate
        description: "",
        action: "",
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
        action: status.action || "",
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
            label: row.data.label || "", // Code sẽ tự động generate từ label
            description: row.data.description,
            action: row.data.action,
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
            action: row.data.action,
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

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-line bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Settings className="text-primary" size={24} />
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Quản lý trạng thái telesales</h1>
              <p className="text-sm text-gray-500">Quản lý các trạng thái cho công việc telesales</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="p-2 rounded-md hover:bg-gray-100 transition"
              title="Làm mới"
            >
              <RotateCcw size={18} className="text-gray-600" />
            </button>
            <button
              onClick={handleAddNew}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition font-medium text-sm"
            >
              <CirclePlus size={18} />
              <span>Tạo trạng thái</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-6 bg-slate-50">
          {/* Bộ lọc */}
          <div className="mb-4">
            <SearchInput
              className="w-[400px]"
              placeholder="Tìm kiếm trạng thái..."
              onChange={(value) => setSearchText(value)}
              onSubmit={() => {
                refetch()
              }}
              debounceDelay={300}
            />
          </div>

          {/* Table riêng cho status */}
          <StatusTable
            statuses={data?.data || []}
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
      </div>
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
  const [showLoading, setShowLoading] = useState(false)

  useEffect(() => {
    let timeout: NodeJS.Timeout
    if (loading) setShowLoading(true)
    else timeout = setTimeout(() => setShowLoading(false), 1000)
    return () => clearTimeout(timeout)
  }, [loading])

  const pageCount = useMemo(
    () => Math.max(1, Math.ceil((total || 0) / Math.max(1, limit))),
    [total, limit],
  )

  const start = (page - 1) * limit + 1
  const end = Math.min(page * limit, total)

  const isEditing = (id: string) => editingRow?.id === id
  const isNewRow = editingRow?.id === "new"

  return (
    <div className="w-full max-w-full relative bg-white rounded-lg border border-line">
      <TableLoadingOverlay show={showLoading} />
      <div className="overflow-auto max-h-[calc(100vh-280px)] border border-line bg-white w-full rounded-md relative custom-scrollbar">
        <table className="min-w-full border-separate border-spacing-0">
          <thead className="sticky top-0 z-10">
            <tr className="text-left text-[0.825rem] tracking-tight font-semibold bg-slate-100">
              <th className="border-r border-line border-b px-3 py-3 text-center min-w-[60px] max-w-[60px] w-[60px]">
                #
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[120px]">
                Hành động
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[150px]">
                Mã trạng thái
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[200px]">
                Tên hiển thị
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[250px]">
                Mô tả
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[120px]">
                Hành động
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[100px] text-center">
                Thứ tự
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[120px]">
                Trạng thái
              </th>
              <th className="border-r border-line border-b px-3 py-3 min-w-[160px]">
                Ngày tạo
              </th>
              <th className="border-line border-b px-3 py-3 min-w-[180px]">
                Cập nhật lần cuối
              </th>
            </tr>
          </thead>

          <tbody>
            {/* New row */}
            {isNewRow && editingRow && (
              <tr className="border-t border-t-line bg-blue-50/30">
                <td className="border-line relative px-3 py-2 border-r border-b text-center min-w-[60px]">
                  <span className="text-blue-600 font-semibold">+</span>
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[120px]">
                  <div className="flex justify-center items-center gap-1">
                    <button
                      onClick={() => onSave(editingRow)}
                      className="p-1.5 rounded hover:bg-green-100 transition"
                      title="Lưu"
                    >
                      <Check size={14} className="text-green-600" />
                    </button>
                    <button
                      onClick={onCancel}
                      className="p-1.5 rounded hover:bg-red-100 transition"
                      title="Hủy"
                    >
                      <X size={14} className="text-red-600" />
                    </button>
                  </div>
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[150px]">
                  <div className="text-gray-400 text-xs italic">Tự động</div>
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[200px]">
                  <input
                    type="text"
                    value={editingRow.data.label || ""}
                    onChange={(e) => onFieldChange("label", e.target.value)}
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Tên hiển thị"
                  />
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[250px]">
                  <input
                    type="text"
                    value={editingRow.data.description || ""}
                    onChange={(e) => onFieldChange("description", e.target.value)}
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Mô tả"
                  />
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[120px]">
                  <input
                    type="text"
                    value={editingRow.data.action || ""}
                    onChange={(e) => onFieldChange("action", e.target.value)}
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Hành động"
                  />
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[100px] text-center">
                  <input
                    type="number"
                    value={editingRow.data.orderIndex ?? 0}
                    onChange={(e) => onFieldChange("orderIndex", parseInt(e.target.value) || 0)}
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary text-center"
                  />
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[120px]">
                  <select
                    value={editingRow.data.isActive ? "true" : "false"}
                    onChange={(e) => onFieldChange("isActive", e.target.value === "true")}
                    className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="true">Kích hoạt</option>
                    <option value="false">Tắt</option>
                  </select>
                </td>
                <td className="border-line relative px-3 py-2 border-r border-b min-w-[160px]">
                  <div className="text-gray-400 text-xs">-</div>
                </td>
                <td className="border-line relative px-3 py-2 border-b min-w-[180px]">
                  <div className="text-gray-400 text-xs">-</div>
                </td>
              </tr>
            )}

            {/* Data rows */}
            {statuses.length === 0 && !isNewRow ? (
              <tr>
                <td
                  colSpan={10}
                  className="font-semibold text-center text-sm py-8 text-slate-500"
                >
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              statuses.map((status, rowIndex) => {
                const isEditable = isEditing(status.id)
                const rowData = isEditable && editingRow ? editingRow.data : null

                return (
                  <tr
                    key={status.id}
                    className={clsx(
                      "border-t border-t-line transition text-[0.825rem] tracking-tight font-medium",
                      isEditable ? "bg-blue-50/30" : "hover:bg-blue-50/50 even:bg-slate-50/50",
                    )}
                  >
                    <td className="border-line relative px-3 py-3 border-r border-b text-center min-w-[60px]">
                      {start + rowIndex}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[120px]">
                      {isEditable ? (
                        <div className="flex justify-center items-center gap-1">
                          <button
                            onClick={() => editingRow && onSave(editingRow)}
                            className="p-1.5 rounded hover:bg-green-100 transition"
                            title="Lưu"
                          >
                            <Check size={14} className="text-green-600" />
                          </button>
                          <button
                            onClick={onCancel}
                            className="p-1.5 rounded hover:bg-red-100 transition"
                            title="Hủy"
                          >
                            <X size={14} className="text-red-600" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-center items-center gap-2">
                          <button
                            onClick={() => onEdit(status)}
                            tabIndex={-1}
                            className="group p-2 rounded-full hover:bg-primary/10 transition"
                            title="Chỉnh sửa"
                          >
                            <Settings
                              size={15}
                              className="text-primary group-hover:scale-110 transition-transform"
                            />
                          </button>
                          <button
                            onClick={() => onDelete(status)}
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
                      )}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[150px]">
                      <div className="font-medium text-gray-600">{status.code}</div>
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[200px]">
                      {isEditable && rowData ? (
                        <input
                          type="text"
                          value={rowData.label || ""}
                          onChange={(e) => onFieldChange("label", e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      ) : (
                        <div className="font-medium">{status.label}</div>
                      )}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[250px]">
                      {isEditable && rowData ? (
                        <input
                          type="text"
                          value={rowData.description || ""}
                          onChange={(e) => onFieldChange("description", e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      ) : (
                        <div className="truncate">{status.description || "-"}</div>
                      )}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[120px]">
                      {isEditable && rowData ? (
                        <input
                          type="text"
                          value={rowData.action || ""}
                          onChange={(e) => onFieldChange("action", e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      ) : (
                        <div>{status.action || "-"}</div>
                      )}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[100px] text-center">
                      {isEditable && rowData ? (
                        <input
                          type="number"
                          value={rowData.orderIndex ?? 0}
                          onChange={(e) => onFieldChange("orderIndex", parseInt(e.target.value) || 0)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary text-center"
                        />
                      ) : (
                        <div>{status.orderIndex}</div>
                      )}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[120px]">
                      {isEditable && rowData ? (
                        <select
                          value={rowData.isActive ? "true" : "false"}
                          onChange={(e) => onFieldChange("isActive", e.target.value === "true")}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                          <option value="true">Kích hoạt</option>
                          <option value="false">Tắt</option>
                        </select>
                      ) : (
                        <StatusBadge variant={status.isActive ? "active" : "inactive"} />
                      )}
                    </td>
                    <td className="border-line relative px-3 py-3 border-r border-b min-w-[160px]">
                      <div className="text-gray-600">{formatDate(status.createdAt, "HH:mm dd/MM/yyyy")}</div>
                    </td>
                    <td className="border-line relative px-3 py-3 border-b min-w-[180px]">
                      <div className="text-gray-600">{formatDate(status.updatedAt, "HH:mm dd/MM/yyyy")}</div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="py-3 px-4 flex justify-between items-center gap-10 border-t border-line bg-white">
        <div className="min-w-max flex items-center gap-3">
          <label className={clsx(BASE_LABEL_CLASS, "!font-medium min-w-max")}>
            Kết quả mỗi trang:
          </label>
          <SelectDropdown<number>
            options={[10, 20, 50, 100, 200].map((v) => ({ label: v, value: v }))}
            value={limit}
            onChange={(v) => setLimit(v as number)}
            buttonClassName="!py-1 !px-2 min-w-[90px]"
          />
        </div>
        <div className="flex items-center gap-10">
          <p className="text-[0.85rem] font-semibold text-slate-700">
            {start} - {end} trên tổng số {formatNumber(total)}
          </p>
          <DataTablePagination
            pageCount={pageCount}
            currentPage={page}
            onPageChange={onChangePage}
          />
        </div>
      </div>
    </div>
  )
})
