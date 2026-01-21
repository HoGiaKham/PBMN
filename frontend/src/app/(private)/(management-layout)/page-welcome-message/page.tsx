"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable from "@/components/common/data-table/DataTable"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deletePageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import type { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { usePageWelcomeMessagesQuery } from "@/features/marketing/facebook-page-welcome-message/queries"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import {
  LuCircleFadingPlus as CircleFadingPlus,
  LuClipboardList as ClipboardList,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import { FacebookPageWelcomeMessagesModal } from "./components/PageWelcomeMessageModal"

export default function PageWelcomeMessagePage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { setMessage } = useMessageToastStore()
  const [selected, setSelected] = useState<PageWelcomeMessage | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination()
  const { data, isLoading, refetch, isRefetching } = usePageWelcomeMessagesQuery({ page, limit })
  const [messages, setMessages] = useState<PageWelcomeMessage[]>([])

  useEffect(() => {
    if (data?.data) setMessages(data.data)
  }, [data])

  // Header section config
  useEffect(() => {
    setHeaderSectionPage({
      title: "Cài đặt tin nhắn mẫu",
      subTitle: "Theo dõi và quản lý các trang Facebook của bạn",
      icon: <ClipboardList className="text-primary" />,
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
          label: "Tạo tin nhắn mẫu",
          onClick: () => handleCreate(),
          icon: <CircleFadingPlus size={19} />,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage, refetch])

  const handleCreate = useCallback(() => {
    setSelected(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((msg: PageWelcomeMessage) => {
    setSelected(msg)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    (msg: PageWelcomeMessage) => {
      deletePageWelcomeMessage(msg.id)
        .then((res) => {
          if (res.success) {
            refetch()
            setMessage([
              {
                content: `[Xóa] Welcome message "${msg.name}" đã bị xóa thành công.`,
                type: "success",
              },
            ])
          } else {
            setMessage([
              {
                content: `[Xóa] Welcome message "${msg.name}" thất bại.`,
                type: "error",
              },
            ])
          }
        })
        .catch((err) => {
          console.error(err)
          setMessage([
            {
              content: `[Xóa] Welcome message "${msg.name}" thất bại.`,
              type: "error",
            },
          ])
        })
    },
    [refetch, setMessage],
  )

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelected(undefined)
  }, [])

  const handleSuccess = useCallback(
    (item: PageWelcomeMessage) => {
      if (!selected) {
        refetch()
      } else {
        setMessages((prev) => prev.map((m) => (m.id === item.id ? item : m)))
      }

      setIsModalOpen(false)
      setSelected(undefined)
    },
    [refetch, selected],
  )

  return (
    <section>
      <div className="p-content">
        <PageWelcomeMessageTable
          data={messages}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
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
        title={selected?.config ? "Cập nhật tin nhắn mẫu" : "Tạo mới tin nhắn mẫu"}
      >
        <FacebookPageWelcomeMessagesModal
          pageWelcomeMessage={selected}
          onClose={handleClose}
          onSuccess={handleSuccess}
        />
      </Modal>
    </section>
  )
}

interface TableProps {
  data: PageWelcomeMessage[]
  total?: number
  page?: number
  limit?: number
  setLimit?: (limit: number) => void
  loading: boolean
  onUpdate: (msg: PageWelcomeMessage) => void
  onDelete: (msg: PageWelcomeMessage) => void
  onChangePage: (page: number) => void
}

const PageWelcomeMessageTable = React.memo(function PageWelcomeMessageTable({
  data,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
  setLimit,
}: TableProps) {
  const columns: DataColumn<PageWelcomeMessage>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row: PageWelcomeMessage) => (
          <div className="flex justify-center items-center gap-2">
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
      { key: "name", field: "name", label: "Tên mẫu tin nhắn" },
      {
        key: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: PageWelcomeMessage) => (
          <div className="text-slate-700">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: PageWelcomeMessage) => (
          <div className="text-slate-700">{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete],
  )

  return (
    <DataTable
      data={data}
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
