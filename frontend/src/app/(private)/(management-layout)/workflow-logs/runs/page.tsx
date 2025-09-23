"use client"

import LinkButton from "@/components/common/button/LinkButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import StatusBadge from "@/components/common/StatusBadge"
import { WorkflowRun } from "@/features/workflow-logs/types"
import { useWorkflowRunsQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { formatDate } from "@/lib/server"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

export default function WorkflowRunsPage() {
  const searchParams = useSearchParams()

  // Giá trị input (text) cho batchId, khởi tạo từ query nếu có
  const initialBatchIdStr = searchParams.get("batchId") ?? ""
  const [batchIdInput, setBatchIdInput] = useState<string>(initialBatchIdStr)

  // Chuyển từ chuỗi sang number (hoặc undefined nếu rỗng / không hợp lệ)
  const parsedBatchId = useMemo(() => {
    const trimmed = batchIdInput.trim()
    const n = Number(trimmed)
    return trimmed !== "" && Number.isFinite(n) ? n : undefined
  }, [batchIdInput])

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  // Reset về trang 1 mỗi khi bộ lọc batchId thay đổi
  useEffect(() => {
    setPage(1)
  }, [parsedBatchId])

  const { data, isLoading, refetch } = useWorkflowRunsQuery({
    page,
    limit,
    batchId: parsedBatchId,
  })

  const columns: DataColumn<WorkflowRun>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[80px] text-center",
        render: (_: any, row) => (
          <div className="inline-flex justify-center">
            <LinkButton
              size="sm"
              variant="outline"
              href={`/workflow-logs/accounts?runId=${row.id}`}
              className="min-w-max"
            >
              Xem lịch sử tài khoản
            </LinkButton>
          </div>
        ),
      },
      { key: "id", field: "id", label: "Run ID", className: "w-[70px] text-right" },
      { key: "batchId", field: "batchId", label: "Batch ID", className: "w-[70px] text-right" },
      {
        key: "workflowName",
        field: "workflowName",
        label: "Workflow",
        className: "w-[230px] truncate",
      },
      {
        key: "status",
        field: "status",
        label: "Trạng thái",
        className: "w-[120px]",
        render: (v) => (
          <StatusBadge
            variant={v === "COMPLETED" ? "active" : "failed"}
            label={v === "COMPLETED" ? "Completed" : "Failed"}
          />
        ),
      },
      {
        key: "startedAt",
        label: "Bắt đầu",
        className: "w-[200px]",
        render: (_: any, row) =>
          row.startedAt ? formatDate(row.startedAt, "HH:mm:ss dd/MM/yyyy") : "-",
      },
      {
        key: "finishedAt",
        label: "Kết thúc",
        className: "w-[200px]",
        render: (_: any, row) =>
          row.finishedAt ? formatDate(row.finishedAt, "HH:mm:ss dd/MM/yyyy") : "-",
      },
    ],
    [],
  )

  return (
    <section>
      <div className="p-content">
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="w-[350px]">
            <SearchInput
              placeholder="Tìm theo Batch ID…"
              defaultValue={batchIdInput}
              onChange={(v) => setBatchIdInput(v)}
              onSubmit={() => {
                setPage(1)
                refetch()
              }}
            />
          </div>
        </div>

        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          totalItems={data?.total ?? 0}
          onPageChange={setPage}
          setLimit={setLimit}
        />
      </div>
    </section>
  )
}
