"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import StatusBadge from "@/components/common/StatusBadge"
import { AdEventResult, AdEventType, WorkflowAdEvent } from "@/features/workflow-logs/types"
import { useAdEventsQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { formatDate } from "@/lib/server"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"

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
  const searchParams = useSearchParams()
  const accountRunIdStr = searchParams.get("accountRunId")
  const accountRunId =
    accountRunIdStr && !Number.isNaN(Number(accountRunIdStr)) ? Number(accountRunIdStr) : undefined

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(50)
  const [eventType, setEventType] = useState<AdEventType | undefined>(undefined)
  const [result, setResult] = useState<AdEventResult | undefined>(undefined)
  const [adId, setAdId] = useState<string>("")

  const { data, isLoading, refetch } = useAdEventsQuery({
    page,
    limit,
    accountRunId, // optional: có thì lọc, không có thì lấy tất cả
    eventType,
    result,
    adId: adId || undefined,
  })

  function normalizeText(str: string) {
    return str
      .normalize("NFD") // tách ký tự base + dấu
      .replace(/[\u0300-\u036f]/g, "") // xoá dấu
      .toLowerCase() // chuyển về thường (tùy chọn)
      .trim() // bỏ khoảng trắng đầu/cuối
  }

  const columns: DataColumn<WorkflowAdEvent>[] = useMemo(
    () => [
      { key: "id", field: "id", label: "ID", className: "w-[100px] text-right" },
      { key: "adId", field: "adId", label: "ID Quảng cáo", className: "w-[220px] truncate" },
      { key: "eventType", field: "eventType", label: "Type", className: "w-[120px] text-center" },
      {
        key: "result",
        field: "result",
        label: "Kết quả",
        className: "w-[120px] text-center",
        render: (v) => (
          <StatusBadge
            variant={["PASS", "OK"].includes(v) ? "active" : "failed"}
            label={["PASS", "OK"].includes(v) ? normalizeText(v) : "Failed"}
            className="!capitalize !text-[0.75rem] font-bold"
          />
        ),
      },
      {
        key: "reason",
        field: "reason",
        label: "Reason",
        className: "w-[240px]",
        rowClassName: "truncate italic text-slate-700",
      },
      { key: "ruleId", field: "ruleId", label: "Rule", className: "w-[200px] truncate" },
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
      <div className="p-content">
        {/* Filters */}
        <div className="mb-3 flex gap-3 items-end flex-wrap">
          <div className="w-[200px]">
            <AdvancedSelectDropdown
              options={EVENT_TYPE_OPTIONS as any}
              value={eventType}
              onChange={(val) => {
                setEventType(val as AdEventType | undefined)
                setPage(1)
                refetch()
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
                refetch()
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
        </div>

        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading}
          page={data?.page ?? page}
          limit={data?.limit ?? limit}
          totalItems={data?.total ?? 0}
          onPageChange={(p) => {
            setPage(p)
            refetch()
          }}
          setLimit={setLimit}
        />
      </div>
    </section>
  )
}
