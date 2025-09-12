"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deleteTemplateCampaign } from "@/features/marketing/template-campaign/services/template-campaign.service"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { useTemplateCampaignsQuery } from "@/hooks/queries/useTemplateCampaignsQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import { CirclePlus, MonitorCog, PencilLine, Trash2 } from "lucide-react"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import TemplateCampaignModalForm from "./components/TemplateCampaignModalForm"
// import TemplateCampaignModalForm from "./components/TemplateCampaignModalForm"

export default function TemplateCampaignPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { setMessage } = useMessageToastStore()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState<TemplateCampaign | undefined>(undefined)
  const { page, setPage, limit, setLimit } = useTablePagination(1, 20)
  const { data, isLoading, refetch } = useTemplateCampaignsQuery({ page, limit })

  const handleCreate = useCallback(() => {
    setSelected(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((row: TemplateCampaign) => {
    setSelected(row)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (row: TemplateCampaign) => {
      try {
        await deleteTemplateCampaign(row.id)
        setMessage([{ type: "success", content: `Đã xoá campaign "${row.name}"` }])
        refetch()
      } catch (e: any) {
        setMessage([{ type: "error", content: e?.message || "Xoá thất bại" }])
      }
    },
    [setMessage, refetch],
  )

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelected(undefined)
  }, [])

  useEffect(() => {
    setHeaderSectionPage({
      title: "Cài đặt mẫu chiến dịch",
      subTitle: "Define & manage template campaigns",
      icon: <MonitorCog className="text-primary" />,
      actions: [
        {
          label: "Tạo Template",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
          className: "pl-2.5 pr-4 flex gap-2 items-center text-[0.8rem] leading-none",
        },
      ],
    })
  }, [setHeaderSectionPage, handleCreate])

  return (
    <section>
      <div className="p-content">
        <TemplateCampaignTable
          campaigns={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={Number(data?.limit)}
          loading={isLoading}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={setPage}
          setLimit={setLimit}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selected ? "Cập nhật Template Campaign" : "Tạo Template Campaign mới"}
      >
        <TemplateCampaignModalForm
          campaign={selected}
          onClose={handleClose}
          onSuccess={() => refetch()}
        />
      </Modal>
    </section>
  )
}

interface TemplateCampaignTableProps {
  campaigns: TemplateCampaign[]
  total?: number
  page?: number
  limit?: number
  loading: boolean
  onUpdate: (row: TemplateCampaign) => void
  onDelete: (row: TemplateCampaign) => void
  onChangePage: (page: number) => void
  setLimit: (limit: number) => void
}

const TemplateCampaignTable = React.memo(function TemplateCampaignTable({
  campaigns,
  total = 0,
  page = 1,
  limit = 20,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
  setLimit,
}: TemplateCampaignTableProps) {
  const columns: DataColumn<TemplateCampaign>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] text-center",
        render: (_: any, row) => (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => onUpdate(row)}
              className="group p-2 rounded-full hover:bg-primary/10"
              title="Chỉnh sửa"
            >
              <PencilLine
                size={15}
                className="text-primary group-hover:scale-110 transition-transform"
              />
            </button>
            <button
              onClick={() => onDelete(row)}
              className="group p-2 rounded-full hover:bg-red-100"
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
        key: "name",
        field: "name",
        label: "Tên campaign",
        className: "w-[260px] truncate",
      },
      {
        key: "createdAt",
        field: "createdAt",
        label: "Ngày tạo",
        className: "w-[200px] whitespace-nowrap",
        render: (v) => <span>{formatDate(v, "HH:mm dd/MM/yyyy")}</span>,
      },
      {
        key: "updatedAt",
        field: "updatedAt",
        label: "Cập nhật",
        className: "w-[200px] whitespace-nowrap",
        render: (v) => <span>{formatDate(v, "HH:mm dd/MM/yyyy")}</span>,
      },
    ],
    [onUpdate, onDelete],
  )

  return (
    <DataTable
      data={campaigns}
      columns={columns}
      loading={loading}
      page={page}
      limit={limit}
      totalItems={total}
      setLimit={setLimit}
      onPageChange={onChangePage}
    />
  )
})
