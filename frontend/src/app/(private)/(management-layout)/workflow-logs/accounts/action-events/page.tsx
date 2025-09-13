"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import StatusBadge from "@/components/common/StatusBadge"
import { ActionEventResult, WorkflowActionEvent } from "@/features/workflow-logs/types"
import { useActionEventsQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { formatDate } from "@/lib/server"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"

const RESULT_OPTIONS = [
  { value: undefined, label: "Tất cả" },
  { value: "SUCCESS", label: "SUCCESS" },
  { value: "FAILED", label: "FAILED" },
] as const

export default function ActionEventsPage() {
  const searchParams = useSearchParams()
  const accountRunIdStr = searchParams.get("accountRunId")
  const accountRunId =
    accountRunIdStr && !Number.isNaN(Number(accountRunIdStr)) ? Number(accountRunIdStr) : undefined

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [result, setResult] = useState<ActionEventResult | undefined>(undefined)
  const [adId, setAdId] = useState<string>("")
  const [action, setAction] = useState<string>("")

  const { data, isLoading, refetch } = useActionEventsQuery({
    page,
    limit,
    accountRunId, // optional: có thì lọc, không có thì lấy tất cả
    result,
    adId: adId || undefined,
    action: action || undefined,
  })

  const columns: DataColumn<WorkflowActionEvent>[] = useMemo(
    () => [
      { key: "id", field: "id", label: "ID", className: "w-[100px] text-right" },
      { key: "adId", field: "adId", label: "Ad ID", className: "w-[220px] truncate" },
      { key: "action", field: "action", label: "Action", className: "w-[200px] truncate" },
      {
        key: "result",
        field: "result",
        label: "Kết quả",
        className: "w-[120px] text-center",
        render: (v) => (
          <StatusBadge
            variant={v === "SUCCESS" ? "active" : "failed"}
            label={v === "SUCCESS" ? "Success" : "Failed"}
            className="capitalize !text-[0.75rem] font-bold"
          />
        ),
      },
      {
        key: "reason",
        field: "reason",
        label: "Reason",
        className: "w-[260px]",
        rowClassName: "truncate italic text-slate-700",
      },
      {
        key: "actionAt",
        label: "Action At",
        className: "w-[200px]",
        render: (_: any, row) => formatDate(row.actionAt, "HH:mm:ss dd/MM/yyyy"),
      },
    ],
    [],
  )

  return (
    <section>
      <div className="p-content">
        {/* Filters */}
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="w-[180px]">
            <AdvancedSelectDropdown
              options={RESULT_OPTIONS as any}
              value={result}
              onChange={(val) => {
                setResult(val as ActionEventResult | undefined)
                setPage(1)
              }}
              label="Result"
              closeAfterSelect
            />
          </div>
          <div className="w-[240px]">
            <SearchInput
              placeholder="Lọc theo Action…"
              onChange={(val) => setAction(val)}
              onSubmit={() => {
                setPage(1)
                refetch()
              }}
              debounceDelay={300}
              className="w-full"
            />
          </div>
          <div className="w-[240px]">
            <SearchInput
              placeholder="Lọc theo Ad ID…"
              onChange={(val) => setAdId(val)}
              onSubmit={() => {
                setPage(1)
                refetch()
              }}
              debounceDelay={300}
              className="w-full"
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
