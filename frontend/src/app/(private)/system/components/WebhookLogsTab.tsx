"use client"

import { getWebhookLogs } from "@/features/webhook/services/webhook.service"
import { WebhookLog } from "@/features/webhook/types/webhook-logs.type"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { WEBHOOK_LOGS_KEY } from "@/lib/constants"
import { formatDate, queryClientParams } from "@/lib/server"
import { useInfiniteQuery } from "@tanstack/react-query"
import clsx from "clsx"
import { useEffect, useRef, useState } from "react"
import { TbReload, TbCopy } from "react-icons/tb"

export default function WebhookLogsTab() {
  const [search, setSearch] = useState("")
  const [event, setEvent] = useState("")

  const { data, isLoading, isFetching, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      ...queryClientParams,
      queryKey: [WEBHOOK_LOGS_KEY, { limit: 200, search, event }],
      initialPageParam: 1,
      queryFn: ({ pageParam }) => getWebhookLogs({ page: pageParam, limit: 200, search, event }),
      getNextPageParam: (lastPage) => {
        return lastPage.page < lastPage.total ? lastPage.page + 1 : undefined
      },
    })

  const loading = useDelayedLoading(isFetching)

  // State để lưu logs hiện tại
  const [logs, setLogs] = useState<WebhookLog[]>([])
  // Ref để track số pages đã xử lý
  const processedPagesCountRef = useRef(0)
  // Ref để track các id đã có
  const existingIdsRef = useRef<Set<number>>(new Set())

  // Sync logs với data từ query
  useEffect(() => {
    if (!data?.pages) {
      setLogs([])
      processedPagesCountRef.current = 0
      existingIdsRef.current = new Set()
      return
    }

    const currentPagesCount = data.pages.length

    // Nếu là lần đầu load hoặc reset (pages = 0 trước đó)
    if (processedPagesCountRef.current === 0 && currentPagesCount > 0) {
      const firstPageLogs = data.pages[0].data
      const ids = new Set(firstPageLogs.map((log) => log.id))
      setLogs(firstPageLogs)
      processedPagesCountRef.current = 1
      existingIdsRef.current = ids
      return
    }

    // Nếu có page mới (số pages tăng lên)
    if (currentPagesCount > processedPagesCountRef.current) {
      // Lấy page mới nhất
      const lastPage = data.pages[currentPagesCount - 1]

      // Nếu page mới nhất là empty array, đánh dấu đã hết dữ liệu
      if (lastPage.data.length === 0) {
        setHasReachedEnd(true)
        processedPagesCountRef.current = currentPagesCount
        return
      }

      // Filter các logs mới chưa có trong existingIds
      const newLogs = lastPage.data.filter((log) => !existingIdsRef.current.has(log.id))

      if (newLogs.length > 0) {
        // Thêm các id mới vào Set
        newLogs.forEach((log) => existingIdsRef.current.add(log.id))

        // Append vào state hiện tại
        setLogs((prevLogs) => [...prevLogs, ...newLogs])
      }

      processedPagesCountRef.current = currentPagesCount
    }
  }, [data])

  // Reset khi search hoặc event thay đổi (query key thay đổi)
  useEffect(() => {
    setLogs([])
    processedPagesCountRef.current = 0
    existingIdsRef.current = new Set()
    setHasReachedEnd(false) // Reset flag khi search/event thay đổi
  }, [search, event])

  const [selectedLog, setSelectedLog] = useState<WebhookLog | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  // Flag để track xem đã hết dữ liệu chưa (khi page trả về empty array)
  const [hasReachedEnd, setHasReachedEnd] = useState(false)

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    const { scrollTop, scrollHeight, clientHeight } = target

    // Chỉ fetch nếu:
    // 1. Chưa hết dữ liệu (hasReachedEnd = false)
    // 2. Có next page (hasNextPage = true)
    // 3. Không đang fetch
    if (
      scrollHeight - scrollTop - clientHeight < 100 &&
      !hasReachedEnd &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage()
    }
  }

  return (
    <div className="flex">
      {/* 🧭 Cột trái */}
      <div className="w-2/5 flex flex-col bg-[#0e141b] text-[#d4d4d4] border border-[#2b3240] rounded-l-md max-h-[85vh]">
        {/* 🔁 Thanh refetch */}
        <div className="bg-[#141a22] border-b border-[#2b3240] px-3 py-2 sticky top-0 z-20">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[0.9rem] font-semibold text-[#e5e7eb]">Webhook Logs</p>
          </div>

          {/* Search inputs */}
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Tìm kiếm theo nội dung..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-[#1c222b] border border-[#2b3240] rounded 
                text-[#d4d4d4] placeholder-[#6b7280] 
                focus:outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc]
                transition-colors"
              />
            </div>
            <div className="flex-1">
              <input
                type="text"
                placeholder="Lọc theo event..."
                value={event}
                onChange={(e) => setEvent(e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-[#1c222b] border border-[#2b3240] rounded 
                text-[#d4d4d4] placeholder-[#6b7280] 
                focus:outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc]
                transition-colors"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                scrollContainerRef.current?.scrollTo({ top: 0 })
                setLogs([])
                processedPagesCountRef.current = 0
                existingIdsRef.current = new Set()
                setHasReachedEnd(false) // Reset flag khi refetch
                refetch()
              }}
              disabled={loading}
              className={clsx(
                "h-[32px] w-[36px] rounded-sm relative",
                loading ? "bg-gray-300 cursor-not-allowed" : "bg-gray-50 hover:bg-gray-200",
                "text-slate-700 font-semibold flex items-center justify-center gap-2",
                "transition-colors",
              )}
            >
              <TbReload size={20} className={clsx(loading ? "animate-spin" : "")} />
            </button>
          </div>
        </div>

        {/* Bảng log */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar"
        >
          {isLoading ? (
            <div className="text-center text-gray-400 py-10">Đang tải dữ liệu...</div>
          ) : logs.length === 0 ? (
            <div className="text-center text-gray-400 py-10">Không có log nào</div>
          ) : (
            <table className="min-w-full text-[0.8rem]">
              <thead className="bg-[#1c222b] sticky top-0 z-10">
                <tr>
                  <th className="px-3 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[80px]">
                    Severity
                  </th>
                  <th className="px-3 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[150px] min-w-[150px]">
                    Thời gian
                  </th>
                  <th className="px-3 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[220px] min-w-[220px]">
                    Source
                  </th>
                  <th className="px-3 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4]">
                    Event
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className={`cursor-pointer transition-colors ${
                      selectedLog?.id === log.id ? "bg-[#007acc33]" : "hover:bg-[#2a2d2e]"
                    }`}
                  >
                    <td className="px-3 py-1.5 font-medium">
                      <StatusBadge
                        id={log.id}
                        isError={
                          (log.metadata?.errors && log.metadata.errors.length > 0) ||
                          log.metadata?.isError ||
                          false
                        }
                      />
                    </td>
                    <td className="px-3 py-1.5 text-[#cccccc]">
                      {formatDate(log.createdAt, "HH:mm:ss dd/MM/yyyy")}
                    </td>
                    <td className="px-3 py-1.5 truncate">
                      <span className="inline-block mr-2 text-[#569cd6]">{log.source}</span>
                      <span
                        className={clsx(
                          "font-medium",
                          (log.metadata?.errors && log.metadata.errors.length > 0) ||
                            log.metadata?.isError
                            ? "text-red-500"
                            : "text-[#4fd1c5]",
                        )}
                      >
                        {log.event}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-[#e5e7eb] truncate">
                      {log.metadata?.events && log.metadata.events.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {log.metadata.events.map((eventType: string, idx: number) => (
                            <span
                              key={idx}
                              className="text-xs px-2 py-0.5 rounded bg-blue-500/20 text-blue-400"
                            >
                              {eventType}
                            </span>
                          ))}
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {isFetchingNextPage && (
            <div className="text-center text-gray-400 py-3">Đang tải thêm...</div>
          )}
        </div>
      </div>

      {/* 📜 Cột phải */}
      <div className="w-3/5 border border-[#2b3240] border-l-0 rounded-r-md p-4 bg-[#0e141b] text-[#d4d4d4] max-h-[85vh] overflow-auto custom-scrollbar">
        {selectedLog ? (
          <>
            <div className="mb-3 flex justify-between items-center">
              <h4 className="text-[0.85rem] font-semibold text-[#cccccc]">ID: {selectedLog.id}</h4>
              <h4 className="text-[0.85rem] font-semibold text-[#cccccc]">
                Time: {formatDate(selectedLog.createdAt, "HH:mm:ss dd/MM/yyyy")}
              </h4>
            </div>
            {/* Events */}
            {selectedLog.metadata?.events && selectedLog.metadata.events.length > 0 && (
              <div className="mb-3">
                <h4 className="text-[0.85rem] font-medium text-[#cccccc] mb-2">Events:</h4>
                <div className="flex flex-wrap gap-1">
                  {selectedLog.metadata.events.map((eventType: string, idx: number) => (
                    <span
                      key={idx}
                      className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30"
                    >
                      {eventType}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Descriptions */}
            {selectedLog.metadata?.descriptions && selectedLog.metadata.descriptions.length > 0 && (
              <div className="mb-3">
                <h4 className="text-[0.85rem] font-medium text-[#cccccc] mb-2">Descriptions:</h4>
                <div className="space-y-2">
                  {selectedLog.metadata.descriptions.map((desc: any, idx: number) => (
                    <div
                      key={idx}
                      className={clsx(
                        "text-xs px-2 py-1.5 rounded border",
                        desc.error
                          ? "bg-red-500/20 text-red-400 border-red-500/30"
                          : "bg-green-500/20 text-green-400 border-green-500/30",
                      )}
                    >
                      <span className="font-semibold">{desc.type}:</span> {desc.description}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              {/* Metadata Section */}
              {selectedLog.metadata && (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-[0.9rem] font-semibold text-[#e5e7eb]">Metadata</h3>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify(selectedLog.metadata, null, 2))
                      }}
                      className="flex items-center gap-1 px-2 py-1 text-xs text-[#d4d4d4] hover:text-[#4fd1c5] hover:bg-[#2a2d2e] rounded transition-colors"
                      title="Copy metadata"
                    >
                      <TbCopy size={16} />
                      <span>Copy</span>
                    </button>
                  </div>
                  {/* JSON Preview */}
                  <pre className="text-xs whitespace-pre-wrap break-all bg-[#1c222b] border border-[#2b3240] rounded p-3 overflow-y-auto overflow-x-hidden custom-scrollbar h-[60vh] text-[#e5e7eb]">
                    {JSON.stringify(selectedLog.metadata, null, 2)}
                  </pre>
                </div>
              )}

              {/* Payload Section */}
              <div className="relative">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[0.9rem] font-semibold text-[#e5e7eb]">Payload</h3>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(JSON.stringify(selectedLog.payload, null, 2))
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-[#d4d4d4] hover:text-[#4fd1c5] hover:bg-[#2a2d2e] rounded transition-colors"
                    title="Copy payload"
                  >
                    <TbCopy size={16} />
                    <span>Copy</span>
                  </button>
                </div>
                <pre className="text-xs whitespace-pre-wrap break-all bg-[#1c222b] border border-[#2b3240] rounded p-3 overflow-y-auto overflow-x-hidden custom-scrollbar h-[60vh] text-[#e5e7eb]">
                  {JSON.stringify(selectedLog.payload, null, 2)}
                </pre>
              </div>
            </div>
          </>
        ) : (
          <div className="text-gray-500 text-sm text-center pt-10">
            Chọn một log ở bên trái để xem chi tiết metadata và payload
          </div>
        )}
      </div>
    </div>
  )
}

const StatusBadge = ({ id, isError }: { id: number; isError: boolean }) => {
  return (
    <div className="relative flex items-center gap-2">
      <p
        className={clsx("h-[18px] w-[3px] rounded-full", isError ? "bg-red-500" : "bg-green-500")}
      ></p>
      <p className={clsx(isError ? "text-red-500" : "text-green-500", "font-semibold")}>{id}</p>
    </div>
  )
}
