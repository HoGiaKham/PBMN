"use client"

import IconButton from "@/components/common/button/IconButton"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import StatusBadge from "@/components/common/StatusBadge"
import { showToast } from "@/components/common/ToastMessage"
import {
  QuickReplyTemplate,
  deleteQuickReplyTemplate,
} from "@/features/conversation-quick-reply-template"
import { formatDate } from "@/lib/server"
import { useCallback, useMemo, useState } from "react"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import { IoAdd } from "react-icons/io5";

interface Props {
  templates: QuickReplyTemplate[]
  loading: boolean
  onRefresh: () => void
  onEdit: (template: QuickReplyTemplate) => void
  onCreate: () => void
}

export default function TemplateList({ templates, loading, onRefresh, onEdit, onCreate }: Props) {
  const [searchName, setSearchName] = useState("")
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  const handleDelete = useCallback(
    async (template: QuickReplyTemplate) => {
      if (!confirm(`Xóa template?`)) return

      try {
        const res = await deleteQuickReplyTemplate(template.id)
        if (res.success) {
          onRefresh()
          showToast({
            status: "success",
            title: "Xóa template",
            content: "Template đã được xóa thành công.",
          })
        }
      } catch {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Không thể xóa template.",
        })
      }
    },
    [onRefresh],
  )

  const columns: DataColumn<QuickReplyTemplate>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: QuickReplyTemplate) => (
          <div className="flex justify-center items-center gap-2">
            <button
              onClick={() => onEdit(row)}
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
              onClick={() => handleDelete(row)}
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
        key: "topic",
        label: "Chủ đề",
        className: "w-[200px]",
        render: (_: any, row: QuickReplyTemplate) =>
          row.topic ? (
            <div className="flex items-center gap-2">
              <div
                className="max-w-[200px] px-5 py-1 rounded-full flex-shrink-0"
                style={{ backgroundColor: row.topic.color }}
              >
                <span className="text-sm font-semibold text-white">{row.topic.name}</span>
              </div>
            </div>
          ) : (
            <span className="text-sm text-slate-400 italic">Không có topic</span>
          ),
      },
      {
        key: "messages",
        label: "Số message",
        className: "w-[120px]",
        render: (_: any, row: QuickReplyTemplate) => (
          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
            {row.messages?.length || 0} message
          </span>
        ),
      },
      {
        key: "isActive",
        field: "isActive",
        label: "Trạng thái",
        className: "w-[100px]",
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "order",
        field: "order",
        label: "Thứ tự",
        className: "w-[80px]",
        render: (value: number) => (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">{value}</span>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[140px]",
        render: (_: any, row: QuickReplyTemplate) => (
          <div className="text-sm">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [handleDelete, onEdit],
  )

  const filteredTemplates = useMemo(() => {
    if (!searchName.trim()) return templates

    const searchLower = searchName.toLowerCase().trim()
    return templates.filter((template) => template.topic?.name.toLowerCase().includes(searchLower))
  }, [templates, searchName])

  return (
    <div className="p-4 bg-white border border-line rounded-lg">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm kiếm theo topic..."
            onChange={(value) => {
              setSearchName(value)
              setPage(1)
            }}
            debounceDelay={300}
          />
          <SingleIconButton
            tabIndex={-1}
            type="button"
            variant="primary"
            onClick={onRefresh}
            icon={<RotateCcw size={17} />}
          />
        </div>
        <div className="flex items-center gap-2">
          <IconButton
            tabIndex={-1}
            type="button"
            variant="primary"
            onClick={onCreate}
            title="Tạo template"
          >
            <IoAdd size={18} />
            Thêm tin nhắn
          </IconButton>
        </div>
      </div>

      <DataTable
        data={filteredTemplates}
        columns={columns}
        loading={loading}
        page={page}
        limit={limit}
        totalItems={filteredTemplates.length}
        onPageChange={setPage}
        setLimit={setLimit}
      />
    </div>
  )
}
