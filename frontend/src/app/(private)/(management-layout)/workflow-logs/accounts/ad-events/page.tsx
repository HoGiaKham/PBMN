"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import StatusBadge from "@/components/common/StatusBadge"
import { AdEventResult, AdEventType, WorkflowAdEvent } from "@/features/workflow-logs/types"
import { useAdEventsQuery } from "@/hooks/queries/useWorkflowLogsQuery"
import { formatDate } from "@/lib/server"
import { useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import AdEventLogModalContent from "./components/AdEventLogModalContent"
import Button from "@/components/common/button/Button"

const EVENT_TYPE_OPTIONS = [
  { value: undefined, label: "Tất cả" },
  { value: "FETCH", label: "Lấy dữ liệu" },
  { value: "VALIDATE", label: "Xác thực" },
] as const

const RESULT_OPTIONS = [
  { value: undefined, label: "Tất cả" },
  { value: "OK", label: "Thành công" },
  { value: "PASS", label: "Hợp lệ" },
  { value: "FAIL", label: "Thất bại" },
] as const

const EVENT_TYPE_MAP: Record<string, { label: string }> = {
  ALL: { label: "Tất cả" },
  FETCH: { label: "Lấy dữ liệu" },
  VALIDATE: { label: "Xác thực" },
}

const STATUS_MAP: Record<string, { label: string; variant: "active" | "failed" }> = {
  PASS: { label: "Hợp lệ", variant: "active" },
  OK: { label: "Thành công", variant: "active" },
  FAIL: { label: "Thất bại", variant: "failed" },
  ERROR: { label: "Lỗi", variant: "failed" },
}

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

  // modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<WorkflowAdEvent | null>(null)
  const [selectedLogs, setSelectedLogs] = useState<any[]>([])

  const { data, isLoading, refetch } = useAdEventsQuery({
    page,
    limit,
    accountRunId,
    eventType,
    result,
    adId: adId || undefined,
  })
  const LABEL_MAP: Record<string, string> = {
    PASS: "Pass",
    OK: "Ok",
    FAIL: "Failed",
  }

  // lấy traversalLogs an toàn cho nhiều shape payload
  const pickTraversalLogs = (row: WorkflowAdEvent): any[] => {
    const a = (row as any)?.data?.traversalLogs
    if (Array.isArray(a)) return a
    const b = (row as any)?.data?.data?.traversalLogs
    if (Array.isArray(b)) return b
    return []
  }

  const columns: DataColumn<WorkflowAdEvent>[] = useMemo(
    () => [
      {
        key: "view",
        label: "Hành động",
        className: "w-[140px] text-center",
        render: (_: any, row) => {
          const hasLogs = pickTraversalLogs(row).length > 0
          return (
            <div className="flex items-center justify-center">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSelectedEvent(row)
                  setSelectedLogs(pickTraversalLogs(row))
                  setIsModalOpen(true)
                }}
                disabled={!hasLogs}
              >
                Xem chi tiết xử lý
              </Button>
            </div>
          )
        },
      },
      { key: "id", field: "id", label: "ID", className: "w-[100px] text-right" },
      { key: "adId", field: "adId", label: "ID Quảng cáo", className: "w-[220px] truncate" },
      {
        key: "eventType",
        field: "eventType",
        label: "Type",
        className: "w-[120px] text-center",
        render: (v) => (EVENT_TYPE_MAP[v]?.label)
      },
      {
        key: "result",
        field: "result",
        label: "Kết quả",
        className: "w-[120px] text-center",
        render: (v) => <StatusBadge variant={STATUS_MAP[v].variant} label={STATUS_MAP[v].label} />,
      },
      {
        key: "reason",
        field: "reason",
        label: "Reason",
        className: "w-[240px]",
        rowClassName: "truncate italic",
      },
      { key: "ruleId", field: "ruleId", label: "Rule", className: "w-[200px] truncate" },
      {
        key: "eventAt",
        label: "Event At",
        className: "w-[200px]",
        render: (_: any, row) => formatDate(row.eventAt, "HH:mm:ss dd/MM/yyyy"),
      },
    ],
    [], // không phụ thuộc state để tránh re-render cột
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

      {/* MODAL: nội dung tách riêng thành component */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={"Lịch sử xử lý chi tiết"}
      >
        <AdEventLogModalContent event={selectedEvent} logs={selectedLogs} />
      </Modal>
    </section>
  )
}
