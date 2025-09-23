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
import LinkButton from "@/components/common/button/LinkButton"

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
        className: "w-[180px] text-center",
        render: (_: any, row) => (
          <div className="flex gap-2 justify-center">
            <LinkButton
              variant="outline"
              size="sm"
              href={`/workflow-logs/accounts/ad-events?accountRunId=${(row as any)?.id ?? ""}`}
              className="min-w-max"
            >
              Xem event quảng cáo
            </LinkButton>
            <LinkButton
              variant="outline"
              size="sm"
              href={`/workflow-logs/accounts/action-events?accountRunId=${(row as any)?.id ?? ""}`}
              className="min-w-max"
            >
              Xem chi tiết actions
            </LinkButton>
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
        className: "w-[220px] truncate",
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
        className: "w-[140px]",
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
