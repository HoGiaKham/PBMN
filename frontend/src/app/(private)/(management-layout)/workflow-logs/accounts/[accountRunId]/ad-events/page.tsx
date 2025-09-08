"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { AdEventResult, AdEventType, WorkflowAdEvent } from "@/features/workflow-logs/types"
import { useAdEventsByAccountRunQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { formatDate } from "@/lib/server"
import { ListChecks } from "lucide-react"
import { useParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"

const EVENT_TYPE_OPTIONS = [
  { value: undefined, label: "Tất cả" },
  { value: "FETCH", label: "FETCH" },
  { value: "VALIDATE", label: "VALIDATE" },
] as const

const RESULT_OPTIONS = [
  { value: undefined, label: "Tất cả" },
  { value: "OK", label: "OK" },
  { value: "PASS", label: "PASS" },
  { value: "FAIL", label: "FAIL" },
] as const

export default function AdEventsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const params = useParams()
  const accountRunId = Number(params?.accountRunId)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)

  const [eventType, setEventType] = useState<AdEventType | undefined>(undefined)
  const [result, setResult] = useState<AdEventResult | undefined>(undefined)
  const [adId, setAdId] = useState<string>("")

  const { data, isLoading, refetch } = useAdEventsByAccountRunQuery(accountRunId, {
    page,
    limit,
    eventType,
    result,
    adId: adId || undefined,
  })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Ad Events",
      subTitle: `AccountRun #${accountRunId}`,
      icon: <ListChecks className="text-primary" />,
    })
  }, [setHeaderSectionPage, accountRunId])

  const columns: DataColumn<WorkflowAdEvent>[] = useMemo(
    () => [
      { key: "id", field: "id", label: "ID", className: "w-[100px] text-right" },
      { key: "adId", field: "adId", label: "Ad ID", className: "w-[220px] truncate" },
      { key: "eventType", field: "eventType", label: "Type", className: "w-[120px] text-center" },
      {
        key: "result",
        field: "result",
        label: "Kết quả",
        className: "w-[120px] text-center",
        render: (v) => (
          <span
            className={`px-2 py-1 rounded text-xs font-medium ${
              v === "OK" || v === "PASS"
                ? "bg-green-100 text-green-700"
                : v === "FAIL"
                  ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-700"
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
        className: "w-[240px] truncate italic text-slate-700",
      },
      {
        key: "ruleId",
        field: "ruleId",
        label: "Rule",
        className: "w-[200px] truncate",
      },
      {
        key: "eventAt",
        label: "Event At",
        className: "w-[200px]",
        render: (_: any, row) => formatDate(row.eventAt, "HH:mm:ss dd/MM/yyyy"),
      },
    ],
    [],
  )

  return (
    <section>
      <div className="p-6">
        {/* Filters */}
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="w-[160px]">
            <AdvancedSelectDropdown
              options={EVENT_TYPE_OPTIONS as any}
              value={eventType}
              onChange={(val) => {
                setEventType(val as AdEventType | undefined)
                setPage(1)
              }}
              label="Event Type"
              closeAfterSelect
            />
          </div>
          <div className="w-[160px]">
            <AdvancedSelectDropdown
              options={RESULT_OPTIONS as any}
              value={result}
              onChange={(val) => {
                setResult(val as AdEventResult | undefined)
                setPage(1)
              }}
              label="Result"
              closeAfterSelect
            />
          </div>
          <div className="w-[260px]">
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
