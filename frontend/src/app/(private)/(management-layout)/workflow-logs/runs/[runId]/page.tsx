"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { formatDate } from "@/lib/server"
import { Users } from "lucide-react"
import { WorkflowAccountRun } from "@/features/workflow-logs/types"
import { useAccountsInRunQuery } from "@/hooks/queries/useWorkflowLogsQuery"

export default function WorkflowAccountRunsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const params = useParams()
  const runId = Number(params?.runId)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  const { data, isLoading } = useAccountsInRunQuery(runId, { page, limit })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Workflow Account Runs",
      subTitle: `Danh sách account runs trong run #${runId}`,
      icon: <Users className="text-primary" />,
    })
  }, [setHeaderSectionPage, runId])

  const columns: DataColumn<WorkflowAccountRun>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[180px] min-w-[180px] max-w-[180px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="flex justify-center gap-2">
            <Link
              href={`/workflow-logs/accounts/${row.id}/ad-events`}
              className="px-3 py-1.5 text-sm rounded border hover:bg-slate-50"
              title="Xem Ad Events"
            >
              Ad Events
            </Link>
            <Link
              href={`/workflow-logs/accounts/${row.id}/action-events`}
              className="px-3 py-1.5 text-sm rounded border hover:bg-slate-50"
              title="Xem Action Events"
            >
              Actions
            </Link>
          </div>
        ),
      },
      { key: "id", field: "id", label: "AccountRun ID", className: "w-[120px] text-right" },
      { key: "provider", field: "provider", label: "Provider", className: "w-[140px] truncate" },
      {
        key: "accountId",
        field: "accountId",
        label: "Account ID",
        className: "w-[200px] truncate",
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
        <div className="mb-4 flex items-center gap-2">
          <label className="text-sm">Limit</label>
          <select
            value={limit}
            onChange={(e) => {
              const v = Number(e.target.value)
              if (v !== limit) {
                setLimit(v)
                if (page !== 1) setPage(1)
              }
            }}
            className="border rounded px-2 py-2"
          >
            {[10, 20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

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
