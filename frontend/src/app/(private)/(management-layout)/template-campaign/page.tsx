"use client"

import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import FacebookTemplateCampaignModal from "@/app/(private)/(management-layout)/template-campaign/components/TemplateCampaignModal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { deleteTemplateCampaign } from "@/features/marketing/template-campaign/services/template-campaign.service"
import type { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { useTemplateCampaignsQuery } from "@/features/marketing/template-campaign/queries"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import {
  LuCirclePlus as CirclePlus,
  LuMonitorCog as MonitorCog,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import SingleIconButton from "@/components/common/button/SingleIconButton"

export default function TemplateCampaignPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { setMessage } = useMessageToastStore()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState<TemplateCampaign | undefined>(undefined)
  const { page, setPage, limit, setLimit } = useTablePagination(1, 20)
  const { data, isLoading, refetch, isRefetching } = useTemplateCampaignsQuery({ page, limit })

  const handleCreate = useCallback(() => {
    setSelected(undefined)
    setIsModalOpen(true)
  }, [])

  const handleUpdate = useCallback((row: TemplateCampaign) => {
    setSelected(row)
    setIsModalOpen(true)
  }, [])

  const handleSave = useCallback(
    (template: TemplateCampaign) => {
      setSelected(template)
      refetch()
    },
    [refetch],
  )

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
      subTitle: "Quản lý và sử dụng lại mẫu chiến dịch có sẵn",
      icon: <MonitorCog className="text-primary" />,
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
          label: "Tạo mẫu chiến dịch",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
  }, [setHeaderSectionPage, handleCreate, refetch])

  return (
    <section>
      <div className="p-content">
        <TemplateCampaignTable
          campaigns={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={limit}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={setPage}
          setLimit={setLimit}
        />
      </div>

      <FacebookTemplateCampaignModal
        selected={selected}
        onSave={handleSave}
        isOpen={isModalOpen}
        setIsOpen={handleClose}
      />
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
        className: "w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="flex items-center justify-center gap-2">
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
        key: "name",
        field: "name",
        label: "Tên template",
        className: "truncate",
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
