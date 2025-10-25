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
import {
  LuCirclePlus as CirclePlus,
  LuColumns3 as Columns3,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import ColumnModalForm from "./components/ColumnModalForm"
import SingleIconButton from "@/components/common/button/SingleIconButton"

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
  const { data, isLoading, refetch, isRefetching } = useColumnsQuery(filter)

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
      subTitle: "Thiết lập và sắp xếp các trường dữ liệu",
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
        {
          label: "Tạo thông số quảng cáo",
          onClick: handleCreate,
          icon: <CirclePlus size={18} />,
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
              label="Trạng thái"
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
              label="Automation"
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
          <span className="px-2 py-1.5 leading-none rounded bg-slate-50 border border-line text-xs font-medium truncate">
            {row.group?.name}
          </span>
        ),
      },
      {
        key: "groupCode",
        label: "Mã nhóm",
        className: "w-[160px] min-w-[160px] max-w-[160px] truncate",
        render: (_: any, row) => <span className="truncate italic">{row.group?.code}</span>,
      },
      {
        key: "format",
        field: "format",
        label: "Format",
        className: "w-[160px] min-w-[160px] max-w-[160px] whitespace-nowrap truncate",
        render: (v) => <span>{v}</span>,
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
                className="px-2 py-1.5 leading-none rounded bg-slate-50 border border-line text-xs font-medium truncate"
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
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "enableWorkflow",
        field: "enableWorkflow",
        label: "Automation",
        className: "w-[140px] min-w-[140px] max-w-[140px] whitespace-nowrap",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "keys",
        field: "keys",
        label: "Keys",
        className: "w-[300px] min-w-[300px] max-w-[300px]",
        render: (keys) => {
          if (!keys?.length) return null

          return (
            <div className="flex flex-wrap gap-1">
              {keys.slice(0, 2).map((k: string) => (
                <span
                  key={k}
                  title={k}
                  className="px-2 py-1 rounded-full bg-slate-50 border border-line text-xs font-medium truncate"
                >
                  {k}
                </span>
              ))}

              {keys.length > 2 && (
                <div className="relative group">
                  <span className="px-2 py-1 rounded-full bg-slate-200 text-slate-600 text-xs font-medium cursor-pointer">
                    +{keys.length - 2}
                  </span>

                  <div className="absolute left-full -top-1 ml-1 z-10 hidden group-hover:block w-max max-w-xs rounded bg-white border border-slate-200 shadow-lg p-2.5 text-xs text-slate-700">
                    {keys.map((k: string) => (
                      <div key={k} className="py-0.5">
                        {k}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        },
      },
      {
        key: "defaultWidth",
        field: "defaultWidth",
        label: "Chiều dài cột",
        className: "w-[120px] min-w-[120px] max-w-[120px] text-right whitespace-nowrap",
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap",
        render: (_: any, row) => <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>,
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap",
        render: (_: any, row) => <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>,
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
