// src/app/(management)/columns/page.tsx
"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { Option } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { FilterColumnRequestDto } from "@/features/table-config/dto/filter-column-request.dto"
import { deleteColumn, getColumnGroups } from "@/features/table-config/services/column-service"
import {
  COLUMN_FORMAT_LABELS,
  ColumnDef,
  ColumnFormat,
  ColumnGroup,
  DataSource,
} from "@/features/table-config/types"
import { useColumnsQuery } from "@/hooks/queries/useColumnsQuery"
import { formatDate } from "@/lib/server"
import { CirclePlus, Columns3, PencilLine, Trash2 } from "lucide-react"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import ColumnModalForm from "./components/ColumnModalForm"

const enableOptions: Option<boolean | null>[] = [
  { value: null, label: "Tất cả" },
  { value: true, label: "Đang bật" },
  { value: false, label: "Đang tắt" },
]

export default function ColumnConfigPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { setMessage } = useMessageToastStore()
  const [groups, setGroups] = useState<ColumnGroup[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState<ColumnDef | undefined>(undefined)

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
  const { data, isLoading, refetch } = useColumnsQuery(filter)

  const formatOptions: Option<ColumnFormat>[] = useMemo(
    () =>
      Object.values(ColumnFormat).map((v) => ({
        value: v,
        label: COLUMN_FORMAT_LABELS[v],
      })),
    [],
  )

  const sourceOptions: Option<DataSource>[] = useMemo(
    () =>
      Object.values(DataSource).map((v) => ({
        value: v,
        label: v,
      })),
    [],
  )

  useEffect(() => {
    const fetchGroups = async () => {
      try {
        const res = await getColumnGroups()
        setGroups(res.data)
      } catch (err) {
        console.error("Failed to load column groups:", err)
      }
    }

    fetchGroups()
  }, [])
  // header actions
  const handleCreate = useCallback(() => {
    setSelected(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((col: ColumnDef) => {
    setSelected(col)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(async (col: ColumnDef) => {
    try {
      await deleteColumn(col.id)
      setMessage([{ type: "success", content: `Đã xoá cột "${col.label}"` }])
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
      title: "Thông số quảng cáo",
      subTitle: "Define & organize table columns",
      icon: <Columns3 className="text-primary" />,
      actions: [
        {
          label: "Tạo dữ liệu mới",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
          className: "pl-2.5 pr-4 flex gap-2 items-center text-[0.8rem] leading-none",
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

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
          <div className="w-[180px]">
            <AdvancedSelectDropdown<boolean | null>
              options={enableOptions}
              value={filter.enable ?? null}
              onChange={(val) =>
                setFilter((prev) => ({
                  ...prev,
                  page: 1,
                  enable: val === null ? undefined : val,
                }))
              }
              label="Enable"
              closeAfterSelect
            />
          </div>
          <div className="w-[240px]">
            <AdvancedSelectDropdown<boolean | null>
              options={enableOptions}
              value={filter.enableWorkflow ?? null}
              onChange={(val) =>
                setFilter((prev) => ({
                  ...prev,
                  page: 1,
                  enableWorkflow: val === null ? undefined : val,
                }))
              }
              label="Enable Workflow"
              closeAfterSelect
            />
          </div>
          <div className="w-[200px]">
            <AdvancedSelectDropdown<ColumnFormat>
              options={[
                { value: null as unknown as ColumnFormat, label: "Tất cả" },
                ...formatOptions,
              ]}
              value={filter.format || null}
              onChange={(val) => {
                setFilter((prev) => ({
                  ...prev,
                  page: 1,
                  format: (val || undefined) as ColumnFormat | undefined,
                }))
              }}
              label={"Format"}
              searchable
            />
          </div>
          <div className="w-[200px]">
            <AdvancedSelectDropdown<DataSource>
              options={[
                { value: null as unknown as DataSource, label: "Tất cả" },
                ...sourceOptions,
              ]}
              value={filter.source ?? null}
              onChange={(val) =>
                setFilter((prev) => ({
                  ...prev,
                  page: 1,
                  source: val || undefined,
                }))
              }
              label="Source"
              searchable
              closeAfterSelect
              labelClassName="capitalize"
            />
          </div>
        </div>

        <ColumnTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading}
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
        <ColumnModalForm
          column={selected}
          groups={groups}
          onClose={handleClose}
          onSuccess={() => refetch()}
        />
      </Modal>
    </section>
  )
}

interface ColumnTableProps {
  loading: boolean
  columnsData: ColumnDef[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (col: ColumnDef) => void
  onDelete: (col: ColumnDef) => void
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
  const columns: DataColumn<ColumnDef>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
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
        key: "key",
        field: "key",
        label: "Key",
        className: "w-[140px] min-w-[140px] max-w-[140px] truncate",
      },
      {
        key: "label",
        field: "label",
        label: "Label",
        className: "w-[300px] min-w-[300px] max-w-[300px] truncate",
      },
      {
        key: "groupName",
        label: "Tên nhóm",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row) => (
          <span className="px-2 py-1.5 leading-none rounded bg-slate-50 border border-line text-slate-700 text-xs font-medium truncate">
            {row.group?.name}
          </span>
        ),
      },
      {
        key: "groupCode",
        label: "Mã nhóm",
        className: "w-[160px] min-w-[160px] max-w-[160px] truncate",
        render: (_: any, row) => (
          <span className="truncate text-slate-700 italic">{row.group?.code}</span>
        ),
      },
      {
        key: "format",
        field: "format",
        label: "Format",
        className: "w-[160px] min-w-[160px] max-w-[160px] whitespace-nowrap truncate",
        render: (v) => <span className="text-slate-700">{v}</span>,
      },
      {
        key: "sources",
        field: "sources",
        label: "Sources",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap truncate",
        render: (sources) => (
          <div className="flex items-center gap-1">
            {sources?.map((source: string) => (
              <span
                key={source}
                className="px-2 py-1.5 leading-none rounded bg-slate-50 border border-line text-slate-700 text-xs font-medium truncate"
              >
                {source}
              </span>
            ))}
          </div>
        ),
      },
      {
        key: "enable",
        field: "enable",
        label: "Trạng thái",
        className: "w-[140px] min-w-[140px] max-w-[140px] whitespace-nowrap",
        render: (value: boolean) => (
          <StatusBadge
            variant={value ? "active" : "inactive"}
            className="!text-[0.75rem] !px-2 !py-0.5"
          />
        ),
      },
      {
        key: "enableWorkflow",
        field: "enableWorkflow",
        label: "Automation",
        className: "w-[140px] min-w-[140px] max-w-[140px] whitespace-nowrap",
        render: (value: boolean) => (
          <StatusBadge
            variant={value ? "active" : "inactive"}
            className="!text-[0.75rem] !px-2 !py-0.5"
          />
        ),
      },
      {
        key: "defaultWidth",
        field: "defaultWidth",
        label: "Width",
        className: "w-[120px] min-w-[120px] max-w-[120px] text-right whitespace-nowrap",
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap",
        render: (_: any, row) => (
          <div className="text-slate-700">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap",
        render: (_: any, row) => (
          <div className="text-slate-700">{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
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
