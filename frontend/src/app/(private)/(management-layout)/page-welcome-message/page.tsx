"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { FacebookPageWelcomeMessagesInner } from "@/components/common/facebook-components/facebook-page-welcome-messages"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deletePageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { usePageWelcomeMessagesQuery } from "@/hooks/queries/usePageWelcomeMessageQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import { Bug, CirclePlus, FileCog, MessagesSquare, PencilLine, Trash2 } from "lucide-react"
import React, { useCallback, useEffect, useMemo, useState } from "react"

export default function PageWelcomeMessagePage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { setMessage } = useMessageToastStore()

  const [selected, setSelected] = useState<PageWelcomeMessage | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination()

  const { data, isLoading, refetch } = usePageWelcomeMessagesQuery({ page, limit })

  // Header section config
  useEffect(() => {
    setHeaderSectionPage({
      title: "Cài đặt tin nhắn mẫu",
      subTitle: "Define & manage template messages",
      icon: <FileCog className="text-primary" />,
      actions: [
        {
          label: "Tạo tin nhắn mẫu",
          onClick: () => handleCreate(),
          icon: <CirclePlus size={19} />,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setHeaderSectionPage])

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

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  return (
    <section>
      <div className="p-content">
        <PageWelcomeMessageTable
          data={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={handleChangePage}
          setLimit={setLimit}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selected?.config ? "Cập nhật tin nhắn mẫu" : "Tạo mới tin nhắn mẫu"}
      >
        <FacebookPageWelcomeMessagesInner
          pageWelcomeMessage={selected?.config}
          onChange={() => {}}
          onClose={handleClose}
          onSuccess={handleClose}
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
      { key: "name", field: "name", label: "Tên Welcome Message" },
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
