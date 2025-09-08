"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { formatDate } from "@/lib/server"
import { Workflow } from "lucide-react"
import { useParams } from "next/navigation"
import { useWorkflowRunsInBatchQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { WorkflowRun } from "@/features/workflow-logs/types"

export default function WorkflowRunsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const params = useParams()
  const batchId = Number(params?.batchId)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  const { data, isLoading } = useWorkflowRunsInBatchQuery(batchId, { page, limit })

  useEffect(() => {
    setHeaderSectionPage({
      title: `Workflow Runs`,
      subTitle: `Danh sách runs trong batch #${batchId}`,
      icon: <Workflow className="text-primary" />,
    })
  }, [setHeaderSectionPage, batchId])

  const columns: DataColumn<WorkflowRun>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="flex justify-center">
            <Link
              href={`/workflow-logs/runs/${row.id}`}
              className="px-3 py-1.5 text-sm rounded border hover:bg-slate-50"
              title="Xem accounts"
            >
              Accounts
            </Link>
          </div>
        ),
      },
      {
        key: "id",
        field: "id",
        label: "Run ID",
        className: "w-[100px] text-right",
      },
      {
        key: "workflowName",
        field: "workflowName",
        label: "Workflow",
        className: "w-[200px] truncate font-medium",
      },
      {
        key: "status",
        field: "status",
        label: "Trạng thái",
        className: "w-[140px] text-center",
        render: (v) => (
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              v === "COMPLETED"
                ? "bg-green-100 text-green-700"
                : v === "FAILED"
                  ? "bg-red-100 text-red-700"
                  : "bg-yellow-100 text-yellow-700"
            }`}
          >
            {v}
          </span>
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
      <div className="p-6">
        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          totalItems={data?.total ?? 0}
          onPageChange={setPage}
        />
      </div>
    </section>
  )
}
