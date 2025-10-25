"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import {
  QuickReplyTemplate,
  deleteQuickReplyTemplate,
} from "@/features/conversation-quick-reply-template"
import { useQuickReplyTemplatesQuery } from "@/hooks/queries/useQuickReplyTemplatesQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import {
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuMessageSquare as MessageSquare,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import QuickReplyTemplateModalForm from "./components/QuickReplyTemplateModalForm"

export default function QuickReplyTemplatePage() {
  const handleCreate = useCallback(() => {
    setSelectedTemplate(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((template: QuickReplyTemplate) => {
    setSelectedTemplate(template)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback((template: QuickReplyTemplate) => {
    deleteQuickReplyTemplate(template.id)
      .then((res) => {
        if (res.success) {
          refetch()
          setMessage([
            {
              content: `[Xóa template] Template "${template.name}" đã bị xóa thành công.`,
              type: "success",
            },
          ])
        } else {
          setMessage([
            {
              content: `[Xóa template] Template "${template.name}" đã bị xóa thất bại.`,
              type: "error",
            },
          ])
        }
      })
      .catch((err) => {
        console.log(err)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelectedTemplate(undefined)
  }, [])

  const { setHeaderSectionPage } = useManagementLayoutState()
  const [selectedTemplate, setSelectedTemplate] = useState<QuickReplyTemplate | undefined>(
    undefined,
  )
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination(1, 20)
  const { data, isLoading, refetch, isRefetching } = useQuickReplyTemplatesQuery(page, limit)
  const { setMessage } = useMessageToastStore()
  const [searchName, setSearchName] = useState<string | undefined>(undefined)

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý template tin nhắn nhanh",
      subTitle: "Quản lý các template tin nhắn nhanh cho cuộc trò chuyện",
      icon: <MessageSquare className="text-primary" />,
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
          label: "Tạo template",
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
        <div className="mb-4">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm kiếm template ..."
            onChange={(value) => setSearchName(value)}
            onSubmit={() => {
              // TODO: Implement search functionality
            }}
            debounceDelay={0}
          />
        </div>
        <QuickReplyTemplateTable
          templates={data?.data || []}
          total={data?.total || 0}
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
        title={selectedTemplate ? "Cập nhật template" : "Thêm template mới"}
      >
        <QuickReplyTemplateModalForm
          template={selectedTemplate}
          onClose={handleClose}
          onSuccess={() => refetch()}
        />
      </Modal>
    </section>
  )
}

interface QuickReplyTemplateTableProps {
  loading: boolean
  templates: QuickReplyTemplate[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (template: QuickReplyTemplate) => void
  onDelete: (template: QuickReplyTemplate) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const QuickReplyTemplateTable = React.memo(function QuickReplyTemplateTable({
  templates,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
  setLimit,
}: QuickReplyTemplateTableProps) {
  const columns: DataColumn<QuickReplyTemplate>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: QuickReplyTemplate) => (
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
      { key: "name", field: "name", label: "Tên template" },
      {
        key: "description",
        field: "description",
        label: "Mô tả",
        render: (value: string) => (
          <div className="max-w-xs truncate" title={value}>
            {value || "Không có mô tả"}
          </div>
        ),
      },
      {
        key: "messages",
        label: "Số message",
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
        render: (value: boolean) => <StatusBadge variant={value ? "active" : "inactive"} />,
      },
      {
        key: "order",
        field: "order",
        label: "Thứ tự",
        render: (value: number) => (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">{value}</span>
        ),
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: QuickReplyTemplate) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: QuickReplyTemplate) => (
          <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete],
  )

  return (
    <DataTable
      data={templates}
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
