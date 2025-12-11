"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable from "@/components/common/data-table/DataTable"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import Modal from "@/components/common/modal/Modal"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import type { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import { useAdActionLogsQuery } from "@/hooks/queries/useAdActionLogsQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import {
  LuClock as ClipboardClock,
  LuClipboardList as ClipboardList,
  LuRotateCcw as RotateCcw,
} from "react-icons/lu"
import React, { useEffect, useMemo, useState } from "react"
import { AdActionLogDetailModal } from "./components/AdActionLogDetailModal"
import StatusBadge from "@/components/common/StatusBadge"
import { AdActionType } from "@/features/marketing/facebook-ad-action/types/enums/ad-action-log.enum"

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

      <Modal isOpen={isModalOpen} onClose={handleClose} title="Lịch sử thao tác quảng cáo">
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
  const STATUS_MAP: Record<string, any> = {
    SUCCESS: {
      variant: "active",
      label: "Thành công",
    },
    FAILED: {
      variant: "failed",
      label: "Thất bại",
    },
    PENDING: {
      variant: "pending",
      label: "Đang xử lý",
    },
  }

  const ACTION_TYPE_MAP: Record<AdActionType, any> = {
    create_new_ad: {
      label: "Tạo mới quảng cáo",
    },
    pause_ad: {
      label: "Tạm dừng quảng cáo",
    },
  }

  const columns: DataColumn<AdActionLog>[] = useMemo(
    () => [
      {
        key: "actions",
        label: "Hành động",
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
      {
        key: "entityType",
        field: "entityType",
        label: "Loại đối tượng",
        className: "min-w-[120px]",
      },
      {
        key: "actionType",
        field: "actionType",
        label: "Hành động",
        className: "min-w-[150px]",
        render: (v: AdActionType) => <div>{ACTION_TYPE_MAP[v].label}</div>,
      },
      {
        key: "status",
        field: "status",
        label: "Trạng thái",
        className: "min-w-[120px]",
        render: (v) => <StatusBadge variant={STATUS_MAP[v].variant} label={STATUS_MAP[v].label} />,
      },
      {
        key: "sourceAdIds",
        field: "sourceAdIds",
        label: "Danh sách quảng cáo gốc",
        className: "w-[400px]",
        render: (_: any, row: AdActionLog) => {
          if (row.sourceAdIds?.length) {
            return (
              <div className="flex flex-wrap gap-1">
                {row.sourceAdIds.slice(0, 2).map((id) => (
                  <span
                    key={id}
                    className="px-2 py-1 rounded-full bg-primary-bg text-primary text-xs font-semibold"
                  >
                    {id}
                  </span>
                ))}

                {row.sourceAdIds.length > 2 && (
                  <div className="relative group">
                    <span className="px-2 py-1 rounded-full bg-slate-200 text-slate-600 text-xs font-medium cursor-pointer">
                      +{row.sourceAdIds.length - 2}
                    </span>

                    <div className="absolute left-full -top-1 ml-1 z-10 hidden group-hover:block w-max max-w-xs rounded bg-white border border-slate-200 shadow-lg p-2.5 text-xs text-slate-700">
                      {row.sourceAdIds.map((id) => (
                        <div key={id} className="py-0.5">
                          {id}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          }
        },
      },
      {
        key: "description",
        field: "description",
        label: "Mô tả",
        className: "min-w-[250px]",
        render: (_: any, row: AdActionLog) => row.description || "-",
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "min-w-[150px]",
        render: (_: any, row: AdActionLog) => (
          <div className="text-slate-700">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "min-w-[150px]",
        render: (_: any, row: AdActionLog) => (
          <div className="text-slate-700">{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
