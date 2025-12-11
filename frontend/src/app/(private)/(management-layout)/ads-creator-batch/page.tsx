"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable from "@/components/common/data-table/DataTable"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import type { AdBatch, AdBatchStatus } from "@/features/marketing/ads-creator/types"
import { useAdBatchesQuery, useAdBatchQuery } from "@/hooks/queries/useAdsCreatorQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { formatDate } from "@/lib/server"
import { LuCircleFadingPlus, LuClock, LuRotateCcw } from "react-icons/lu"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import BatchDetail from "./components/BatchDetail"

const BATCH_STATUS_MAP: Record<
  AdBatchStatus,
  { variant: "active" | "inactive" | "failed"; label: string }
> = {
  pending: { variant: "inactive", label: "Chờ xử lý" },
  running: { variant: "active", label: "Đang chạy" },
  partial_failed: { variant: "failed", label: "Lỗi một phần" },
  failed: { variant: "failed", label: "Thất bại" },
  succeeded: { variant: "active", label: "Thành công" },
}

export default function AdsCreatorPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [selectedBatchId, setSelectedBatchId] = useState<string | undefined>(undefined)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const { page, limit, setPage, setLimit } = useTablePagination()
  const { data, isLoading, refetch, isRefetching } = useAdBatchesQuery(page, limit)
  const {
    data: batchDetail,
    isLoading: loadingDetail,
    refetch: refetchDetail,
    isRefetching: isRefetchingDetail,
  } = useAdBatchQuery(selectedBatchId)

  useEffect(() => {
    setHeaderSectionPage({
      title: "Lịch sử tạo quảng cáo",
      subTitle: "Theo dõi các lần tạo quảng cáo thông qua ứng dụng",
      icon: <LuClock size={20} className="text-primary" />,
      actions: [
        {
          icon: <LuRotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
          },
        },
        {
          label: "Tạo quảng cáo",
          href: "/ads-creator",
          icon: <LuCircleFadingPlus size={17} />,
        },
      ],
    })
  }, [setHeaderSectionPage, refetch])

  const handleDetail = useCallback((batch: AdBatch) => {
    setSelectedBatchId(batch.id)
    setIsDetailModalOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    setIsDetailModalOpen(false)
    setSelectedBatchId(undefined)
  }, [])

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  return (
    <section>
      <div className="p-content">
        <AdBatchTable
          data={data?.data || []}
          total={data?.total}
          page={page}
          limit={limit}
          loading={isLoading || isRefetching}
          onDetail={handleDetail}
          onChangePage={handleChangePage}
          setLimit={setLimit}
        />
      </div>

      {/* Modal xem chi tiết batch + jobs */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={handleClose}
        title={`Phiên tạo quảng cáo #${batchDetail?.id}`}
      >
        <BatchDetail
          batch={batchDetail}
          refetch={refetchDetail}
          loading={loadingDetail || isRefetchingDetail}
        />
      </Modal>
    </section>
  )
}

interface TableProps {
  data: AdBatch[]
  total?: number
  page?: number
  limit?: number
  setLimit?: (limit: number) => void
  loading: boolean
  onDetail: (batch: AdBatch) => void
  onChangePage: (page: number) => void
}

const AdBatchTable = React.memo(function AdBatchTable({
  data,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onDetail,
  onChangePage,
  setLimit,
}: TableProps) {
  const columns: DataColumn<AdBatch>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[100px] text-center",
        render: (_: any, row: AdBatch) => (
          <SingleIconButton
            tabIndex={-1}
            onClick={() => onDetail(row)}
            title="Chi tiết"
            icon={<LuClock size={17} className="text-primary" />}
          />
        ),
      },
      { key: "id", field: "id", label: "ID", className: "w-[120px]" },
      {
        key: "status",
        field: "status",
        label: "Trạng thái",
        className: "w-[160px]",
        render: (value: AdBatchStatus) => {
          const { variant, label } = BATCH_STATUS_MAP[value]
          return <StatusBadge variant={variant} label={label} />
        },
      },
      { key: "total", field: "total", label: "Tổng", className: "w-[300px]" },
      { key: "done", field: "done", label: "Hoàn thành", className: "w-[300px]" },
      { key: "failed", field: "failed", label: "Thất bại", className: "w-[300px]" },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "min-w-[300px]",
        render: (_: any, row: AdBatch) => (
          <div className="text-slate-700">{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onDetail],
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
