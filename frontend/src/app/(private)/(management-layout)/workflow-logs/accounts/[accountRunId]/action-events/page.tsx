"use client"

import React, { useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { formatDate } from "@/lib/server"
import { Bolt } from "lucide-react"
import { ActionEventResult, WorkflowActionEvent } from "@/features/workflow-logs/types"
import { useActionEventsByAccountRunQuery } from "@/hooks/queries/useWorkflowLogsQuery"

const RESULT_OPTIONS = [
  { value: undefined, label: "Tất cả" },
  { value: "SUCCESS", label: "SUCCESS" },
  { value: "FAILED", label: "FAILED" },
] as const

export default function ActionEventsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const params = useParams()
  const accountRunId = Number(params?.accountRunId)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)

  const [result, setResult] = useState<ActionEventResult | undefined>(undefined)
  const [adId, setAdId] = useState<string>("")
  const [action, setAction] = useState<string>("")

  const { data, isLoading, refetch } = useActionEventsByAccountRunQuery(accountRunId, {
    page,
    limit,
    result,
    adId: adId || undefined,
    action: action || undefined,
  })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Action Events",
      subTitle: `AccountRun #${accountRunId}`,
      icon: <Bolt className="text-primary" />,
    })
  }, [setHeaderSectionPage, accountRunId])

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
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              v === "SUCCESS" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {v}
          </span>
        ),
      },
      {
        key: "reason",
        field: "reason",
        label: "Reason",
        className: "w-[260px] truncate italic text-slate-700",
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
      <div className="p-6">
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

          <div className="ml-auto flex items-center gap-2">
            <label className="text-sm">Limit</label>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value))
                setPage(1)
              }}
              className="border rounded px-2 py-2"
            >
              {[20, 50, 100, 200].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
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
        />
      </div>
    </section>
  )
}
