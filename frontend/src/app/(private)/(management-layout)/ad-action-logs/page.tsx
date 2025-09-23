"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import { useAdActionLogsQuery } from "@/hooks/queries/useAdActionLogsQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import { ClipboardClock, ClipboardList, RotateCcw } from "lucide-react"
import React, { useEffect, useMemo, useState } from "react"
import { AdActionLogDetailModal } from "./components/AdActionLogDetailModal"
import StatusBadge from "@/components/common/StatusBadge"

export default function AdActionLogsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { page, limit, setPage, setLimit } = useTablePagination()
  const { data, isLoading, refetch, isRefetching } = useAdActionLogsQuery({ page, limit })
  const [logs, setLogs] = useState<AdActionLog[]>([])
  const [selected, setSelected] = useState<AdActionLog | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleViewDetail = (log: AdActionLog) => {
    setSelected(log)
    setIsModalOpen(true)
  }

  const handleClose = () => {
    setIsModalOpen(false)
    setSelected(undefined)
  }

  useEffect(() => {
    if (data?.data) setLogs(data.data)
  }, [data])

  // Header section config
  useEffect(() => {
    setHeaderSectionPage({
      title: "Lịch sử thao tác quảng cáo",
      subTitle: "Theo dõi các hành động như mở rộng, tạm dừng, khôi phục...",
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
      ],
    })
  }, [setHeaderSectionPage, refetch])

  return (
    <section>
      <div className="p-content">
        <AdActionLogsTable
          data={logs}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onChangePage={setPage}
          setLimit={setLimit}
          onViewDetail={handleViewDetail}
        />
      </div>

      <Modal isOpen={isModalOpen} onClose={handleClose} title="Chi tiết log">
        <AdActionLogDetailModal log={selected} onClose={handleClose} />
      </Modal>
    </section>
  )
}

interface TableProps {
  data: AdActionLog[]
  total?: number
  page?: number
  limit?: number
  setLimit?: (limit: number) => void
  loading: boolean
  onChangePage: (page: number) => void
  onViewDetail: (log: AdActionLog) => void
}

const AdActionLogsTable = React.memo(function AdActionLogsTable({
  data,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onChangePage,
  setLimit,
  onViewDetail,
}: TableProps) {
  const columns: DataColumn<AdActionLog>[] = useMemo(
    () => [
      {
        key: "actions",
        label: "Chi tiết",
        className: "w-[100px] text-center",
        render: (_: any, row: AdActionLog) => (
          <div className="flex justify-center items-center gap-2">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onViewDetail(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<ClipboardClock size={16} />}
            />
          </div>
        ),
      },
      { key: "adAccountId", field: "adAccountId", label: "Tài khoản quảng cáo" },
      { key: "entityType", field: "entityType", label: "Loại đối tượng" },
      { key: "actionType", field: "actionType", label: "Hành động" },
      {
        key: "status",
        field: "status",
        label: "Trạng thái",
        render: (v) => (
          <StatusBadge
            variant={["SUCCESS"].includes(v) ? "active" : "failed"}
            label={["SUCCESS"].includes(v) ? "Thành công" : "Thất bại"}
          />
        ),
      },
      {
        key: "sourceAdIds",
        field: "sourceAdIds",
        label: "Danh sách Ad gốc",
        render: (_: any, row: AdActionLog) => {
          if (row.sourceAdIds?.length) {
            return (
              <div className="flex flex-wrap gap-1">
                {row.sourceAdIds.map((id) => (
                  <span
                    key={id}
                    className="px-2 py-1 rounded-full bg-primary-bg text-primary text-xs font-semibold"
                  >
                    {id}
                  </span>
                ))}
              </div>
            )
          }
        },
      },
      {
        key: "description",
        field: "description",
        label: "Mô tả",
        render: (_: any, row: AdActionLog) => row.description || "-",
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: AdActionLog) => (
          <div className="text-slate-700">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: AdActionLog) => (
          <div className="text-slate-700">{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onViewDetail],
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
