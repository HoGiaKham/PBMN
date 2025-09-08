"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import { formatDate } from "@/lib/server"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { useWorkflowAccountsQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { WorkflowAccountRun } from "@/features/workflow-logs/types"
import { BaseTextInput } from "@/components/common/form"
import StatusBadge from "@/components/common/StatusBadge"

export default function WorkflowAccountsPage() {
  const searchParams = useSearchParams()

  // Khởi tạo từ query (?accountRunId=&runId=)
  const initialAccountRunIdStr = searchParams.get("accountRunId") ?? ""
  const initialRunIdStr = searchParams.get("runId") ?? ""

  const [accountRunIdInput, setAccountRunIdInput] = useState<string>(initialAccountRunIdStr)
  const [runIdInput, setRunIdInput] = useState<string>(initialRunIdStr)

  // Parse về number | undefined
  const parsedAccountRunId = useMemo(() => {
    const t = accountRunIdInput.trim()
    const n = Number(t)
    return t !== "" && Number.isFinite(n) ? n : undefined
  }, [accountRunIdInput])

  const parsedRunId = useMemo(() => {
    const t = runIdInput.trim()
    const n = Number(t)
    return t !== "" && Number.isFinite(n) ? n : undefined
  }, [runIdInput])

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)

  // Reset trang khi thay đổi filter
  useEffect(() => {
    setPage(1)
  }, [parsedAccountRunId, parsedRunId])

  const { data, isLoading, refetch } = useWorkflowAccountsQuery({
    page,
    limit,
    accountRunId: parsedAccountRunId,
    runId: parsedRunId,
  })

  const columns: DataColumn<WorkflowAccountRun>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[270px] text-center",
        render: (_: any, row) => (
          <div className="flex gap-2 justify-center">
            <Link
              href={`/workflow-logs/accounts/ad-events?accountRunId=${(row as any)?.id ?? ""}`}
              className="inline-flex px-3 py-1.5 text-[0.825rem] rounded font-semibold text-slate-700 border border-line hover:border-primary hover:text-primary hover:bg-primary-bg transition-all"
            >
              Xem event quảng cáo 
            </Link>
            <Link
              href={`/workflow-logs/accounts/action-events?accountRunId=${(row as any)?.id ?? ""}`}
              className="inline-flex px-3 py-1.5 text-[0.825rem] rounded font-semibold text-slate-700 border border-line hover:border-primary hover:text-primary hover:bg-primary-bg transition-all"
            >
              Xem chi tiết actions
            </Link>
          </div>
        ),
      },
      {
        key: "id",
        label: "Account Run ID",
        className: "w-[140px] text-right",
        render: (_: any, row) => (row as any)?.id ?? "-",
      },
      {
        key: "runId",
        label: "Run ID",
        className: "w-[120px] text-right",
        render: (_: any, row) => (row as any)?.runId ?? (row as any)?.workflowRunId ?? "-",
      },
      {
        key: "account",
        label: "Tài khoản",
        className: "w-[220px] truncate font-medium",
        render: (_: any, row) =>
          (row as any)?.accountName ??
          (row as any)?.accountUsername ??
          (row as any)?.username ??
          (row as any)?.accountId ??
          "-",
      },
      {
        key: "status",
        field: "status",
        label: "Trạng thái",
        className: "w-[140px] text-center",
        render: (v) => (
          <StatusBadge
            variant={v === "COMPLETED" ? "active" : "inactive"}
            label={v === "COMPLETED" ? "Completed" : "Failed"}
            className="capitalize !text-[0.75rem] font-bold"
          />
        )
      },
      {
        key: "startedAt",
        label: "Bắt đầu",
        className: "w-[200px]",
        render: (_: any, row) => {
          const v = (row as any)?.startedAt ?? (row as any)?.startTime
          return v ? formatDate(v, "HH:mm:ss dd/MM/yyyy") : "-"
        },
      },
      {
        key: "finishedAt",
        label: "Kết thúc",
        className: "w-[200px]",
        render: (_: any, row) => {
          const v = (row as any)?.finishedAt ?? (row as any)?.endTime
          return v ? formatDate(v, "HH:mm:ss dd/MM/yyyy") : "-"
        },
      },
    ],
    [],
  )

  return (
    <section>
      <div className="p-content">
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="w-[300px]">
            <SearchInput
              placeholder="Tìm theo Account Run ID…"
              defaultValue={initialAccountRunIdStr}
              onChange={(v) => setAccountRunIdInput(v)}
              onSubmit={() => {
                setPage(1)
                refetch()
              }}
            />
          </div>
          <div className="w-[300px]">
            <BaseTextInput
              placeholder="Tìm theo Run ID…"
              value={initialRunIdStr}
              onChange={(v) => setRunIdInput(v)}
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
