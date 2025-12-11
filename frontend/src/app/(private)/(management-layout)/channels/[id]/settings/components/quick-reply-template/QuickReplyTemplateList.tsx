"use client"

import IconButton from "@/components/common/button/IconButton"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable from "@/components/common/data-table/DataTable"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import {
  deleteQuickReplyTemplate,
  updateQuickReplyTemplate,
} from "@/features/conversation-quick-reply-template"
import type { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"
import { useCallback, useEffect, useMemo, useState } from "react"
import { IoAdd } from "react-icons/io5"
import {
  LuArrowDown,
  LuArrowUp,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
} from "react-icons/lu"

interface Props {
  templates: QuickReplyTemplate[]
  loading: boolean
  onRefresh: () => void
  onEdit: (template: QuickReplyTemplate) => void
  onCreate: () => void
}

export default function TemplateList({ templates, loading, onRefresh, onEdit, onCreate }: Props) {
  const [searchName, setSearchName] = useState("")
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null)
  const [localTemplates, setLocalTemplates] = useState<QuickReplyTemplate[]>(templates)

  // Sync local state với props khi templates thay đổi từ bên ngoài
  useEffect(() => {
    setLocalTemplates(templates)
  }, [templates])

  const sortedTemplates = useMemo(() => {
    return [...localTemplates].sort((a, b) => {
      if (a.order !== b.order) {
        return a.order - b.order
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [localTemplates])

  const handleMoveOrder = useCallback(
    async (template: QuickReplyTemplate, direction: "up" | "down") => {
      const currentIndex = sortedTemplates.findIndex((t) => t.id === template.id)
      if (currentIndex === -1) return

      let targetIndex: number
      if (direction === "up") {
        targetIndex = currentIndex - 1
        if (targetIndex < 0) return // Đã ở đầu danh sách
      } else {
        targetIndex = currentIndex + 1
        if (targetIndex >= sortedTemplates.length) return // Đã ở cuối danh sách
      }

      const targetTemplate = sortedTemplates[targetIndex]

      // Swap order - sử dụng index làm order để đảm bảo đúng
      // Hotfix: Nếu currentIndex = 0, vẫn dùng index làm order (0 cho vị trí đầu tiên)
      const newOrder = targetIndex
      const targetNewOrder = currentIndex

      // Lưu snapshot để rollback nếu có lỗi
      const previousTemplates = [...localTemplates]

      // Update local state ngay lập tức để UI phản hồi ngay
      setLocalTemplates((prev) =>
        prev.map((t) => {
          if (t.id === template.id) {
            return { ...t, order: newOrder }
          }
          if (t.id === targetTemplate.id) {
            return { ...t, order: targetNewOrder }
          }
          return t
        }),
      )

      setUpdatingOrder(template.id)

      try {
        // Update cả 2 templates trên server với order = index
        await Promise.all([
          updateQuickReplyTemplate(template.id, { order: newOrder }),
          updateQuickReplyTemplate(targetTemplate.id, { order: targetNewOrder }),
        ])

        // Không cần refresh vì đã update local state
        showToast({
          status: "success",
          title: "Cập nhật thứ tự",
          content: "Thứ tự template đã được cập nhật thành công.",
        })
      } catch (error: any) {
        // Rollback local state nếu có lỗi
        setLocalTemplates(previousTemplates)
        showToast({
          status: "failed",
          title: "Lỗi",
          content: error.message || "Không thể cập nhật thứ tự template.",
        })
      } finally {
        setUpdatingOrder(null)
      }
    },
    [sortedTemplates, localTemplates],
  )

  const handleDelete = useCallback(
    async (template: QuickReplyTemplate) => {
      if (!confirm(`Xóa template?`)) return

      // Update local state ngay lập tức
      setLocalTemplates((prev) => prev.filter((t) => t.id !== template.id))

      try {
        const res = await deleteQuickReplyTemplate(template.id)
        if (res.success) {
          showToast({
            status: "success",
            title: "Xóa template",
            content: "Template đã được xóa thành công.",
          })
        } else {
          // Rollback nếu có lỗi
          setLocalTemplates(templates)
        }
      } catch {
        // Rollback nếu có lỗi
        setLocalTemplates(templates)
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Không thể xóa template.",
        })
      }
    },
    [templates],
  )

  const columns: DataColumn<QuickReplyTemplate>[] = useMemo(
    () => [
      {
        key: "order",
        label: "",
        className: "w-[80px] text-center",
        render: (_: any, row: QuickReplyTemplate) => {
          const currentIndex = sortedTemplates.findIndex((t) => t.id === row.id)
          const isFirst = currentIndex === 0
          const isLast = currentIndex === sortedTemplates.length - 1
          const isUpdating = updatingOrder === row.id

          return (
            <div className="flex justify-center items-center gap-1">
              <button
                onClick={() => handleMoveOrder(row, "up")}
                disabled={isFirst || isUpdating}
                tabIndex={-1}
                className="w-8 h-8 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center justify-center transition disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-blue-50"
                title="Di chuyển lên"
              >
                <LuArrowUp size={16} className="text-blue-600" />
              </button>
              <button
                onClick={() => handleMoveOrder(row, "down")}
                disabled={isLast || isUpdating}
                tabIndex={-1}
                className="w-8 h-8 rounded-md bg-blue-50 hover:bg-blue-100 border border-blue-200 flex items-center justify-center transition disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-blue-50"
                title="Di chuyển xuống"
              >
                <LuArrowDown size={16} className="text-blue-600" />
              </button>
            </div>
          )
        },
      },
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: QuickReplyTemplate) => {
          return (
            <div className="flex justify-center items-center gap-1">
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
          )
        },
      },
      {
        key: "topic",
        label: "Chủ đề",
        className: "w-[160px]",
        render: (_: any, row: QuickReplyTemplate) =>
          row.topic ? (
            <div className="flex items-center gap-2">
              <div
                className="w-[160px] text-center px-4 py-0.5 rounded-full shrink-0"
                style={{ backgroundColor: row.topic.color }}
              >
                <span className="text-[0.85rem] font-medium text-white">{row.topic.name}</span>
              </div>
            </div>
          ) : (
            <span className="text-[0.85rem] font-medium text-slate-400 italic">Không có topic</span>
          ),
      },
      {
        key: "message",
        label: "Tin nhắn",
        render: (_: any, row: QuickReplyTemplate) => (
          <p className="line-clamp-1 text-slate-600">
            {row.messages?.map((message) => message.text).join(", ")}
          </p>
        ),
      },
    ],
    [handleDelete, onEdit, handleMoveOrder, sortedTemplates, updatingOrder],
  )

  const filteredTemplates = useMemo(() => {
    let result = sortedTemplates

    // Filter by search name
    if (searchName.trim()) {
      const searchLower = searchName.toLowerCase().trim()
      result = result.filter((template) => template.topic?.name.toLowerCase().includes(searchLower))
    }

    return result
  }, [sortedTemplates, searchName])

  return (
    <div className="p-3 bg-white border border-line rounded-lg">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm kiếm theo topic..."
            onChange={(value) => {
              setSearchName(value)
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
        page={1}
        limit={10000}
        totalItems={filteredTemplates.length}
        onPageChange={() => {}}
        hidePagination={true}
      />
    </div>
  )
}
