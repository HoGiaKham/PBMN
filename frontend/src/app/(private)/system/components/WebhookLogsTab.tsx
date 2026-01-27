"use client"

import { getWebhookLogs } from "@/features/webhook/services/webhook.service"
import type { WebhookLog } from "@/features/webhook/types/webhook-logs.type"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { WEBHOOK_LOGS_KEY } from "@/lib/constants"
import { formatDate, queryClientParams } from "@/lib/server"
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { TbCopy, TbCheck, TbClock } from "react-icons/tb"
import { LuSearch, LuRefreshCw } from "react-icons/lu"
import { showToast } from "@/components/common/ToastMessage"
import type { GetWebhookLogsDto } from "@/features/webhook/dto/get-webhook-logs.dto"

export default function WebhookLogsTab() {
  const queryClient = useQueryClient()

  // Form refs - không trigger re-render khi typing
  const searchInputRef = useRef<HTMLInputElement>(null)
  const eventInputRef = useRef<HTMLInputElement>(null)
  const sourceInputRef = useRef<HTMLInputElement>(null)
  const eventsInputRef = useRef<HTMLInputElement>(null)

  // Query params - chỉ update khi form submit
  const [search, setSearch] = useState("")
  const [event, setEvent] = useState("")
  const [source, setSource] = useState("")
  const [events, setEvents] = useState("")

  const {
    data,
    isLoading,
    isFetching,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    ...queryClientParams,
    queryKey: [WEBHOOK_LOGS_KEY, { limit: 200, search, event, source, events }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const payload: GetWebhookLogsDto = { page: pageParam, limit: 200 }
      if (search) payload.search = search
      if (event) payload.event = event
      if (source) payload.source = source
      if (events) payload.events = events

      return getWebhookLogs(payload)
    },
    getNextPageParam: (lastPage) => {
      // Nếu số lượng items < limit thì đã hết dữ liệu
      return lastPage.data.length < lastPage.limit ? undefined : lastPage.page + 1
    },
  })

  // State để lưu logs hiện tại
  const [logs, setLogs] = useState<WebhookLog[]>([])
  // Ref để track số pages đã xử lý
  const processedPagesCountRef = useRef(0)
  // Ref để track các id đã có
  const existingIdsRef = useRef<Set<string>>(new Set())
  // Ref để track query key hiện tại để detect khi query key thay đổi
  const currentQueryKeyRef = useRef<string>("")

  // Delay loading để tránh flash
  // Chỉ hiển thị loading khi: đang load lần đầu HOẶC đang fetch và chưa có data
  const hasDataPages = Boolean(data?.pages && data.pages.length > 0)
  const isInitialLoading = isLoading || (isFetching && !hasDataPages && logs.length === 0)
  const visibleLoading = useDelayedLoading(isInitialLoading, 300)

  // Sync logs với data từ query
  useEffect(() => {
    // Tạo query key string để detect khi query key thay đổi
    const queryKey = `${search}_${event}_${source}_${events}`

    // Nếu query key thay đổi, reset tất cả để xử lý data mới
    if (currentQueryKeyRef.current !== queryKey) {
      setLogs([])
      processedPagesCountRef.current = 0
      existingIdsRef.current = new Set()
      currentQueryKeyRef.current = queryKey
      // Return ngay để chờ data mới
      return
    }

    // Nếu đang loading và chưa có data, không xử lý gì
    if (isLoading && !data) {
      return
    }

    // Nếu không có data, chỉ reset nếu không đang loading
    if (!data || !data.pages || data.pages.length === 0) {
      // Chỉ reset logs nếu không đang loading để tránh flash
      if (!isLoading && !isFetching) {
        // Chỉ reset nếu logs hiện tại không rỗng (tránh reset không cần thiết)
        if (logs.length > 0) {
          setLogs([])
        }
        processedPagesCountRef.current = 0
        existingIdsRef.current = new Set()
      }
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

      // Nếu page mới nhất là empty array, không cần xử lý gì thêm
      if (lastPage.data.length === 0) {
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
  }, [data, search, event, source, events, isLoading, isFetching, logs.length])

  const [selectedLog, setSelectedLog] = useState<WebhookLog | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)

  // State để track việc copy thành công
  const [copiedMetadata, setCopiedMetadata] = useState(false)
  const [copiedPayload, setCopiedPayload] = useState(false)

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    // Disable scroll listener khi không còn dữ liệu
    if (!hasNextPage || isFetchingNextPage) return

    const target = e.currentTarget
    const { scrollTop, scrollHeight, clientHeight } = target

    if (scrollHeight - scrollTop - clientHeight < 100) {
      fetchNextPage()
    }
  }

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const newSearch = searchInputRef.current?.value.trim() || ""
    const newEvent = eventInputRef.current?.value.trim() || ""
    const newSource = sourceInputRef.current?.value.trim() || ""
    const newEvents = eventsInputRef.current?.value.trim() || ""

    // Reset state trước khi update để trigger query refetch
    setLogs([])
    processedPagesCountRef.current = 0
    existingIdsRef.current = new Set()
    currentQueryKeyRef.current = ""

    // Update search/event/source/events - queryKey thay đổi sẽ trigger refetch tự động
    setSearch(newSearch)
    setEvent(newEvent)
    setSource(newSource)
    setEvents(newEvents)

    // Reset scroll về đầu
    scrollContainerRef.current?.scrollTo({ top: 0 })
  }

  const handleReload = () => {
    // Reset state
    setLogs([])
    processedPagesCountRef.current = 0
    existingIdsRef.current = new Set()
    currentQueryKeyRef.current = ""

    // Reset scroll về đầu
    scrollContainerRef.current?.scrollTo({ top: 0 })

    // Reset query về trạng thái ban đầu và refetch từ page đầu
    queryClient.resetQueries({
      queryKey: [WEBHOOK_LOGS_KEY, { limit: 200, search, event, source, events }],
    })

    // Refetch từ đầu
    refetch()
  }

  const handleCopyMetadata = async () => {
    if (!selectedLog?.metadata) return

    try {
      await navigator.clipboard.writeText(JSON.stringify(selectedLog.metadata, null, 2))
      setCopiedMetadata(true)
      showToast({
        status: "success",
        title: "Đã copy",
        content: "Metadata đã được copy vào clipboard",
        duration: 2000,
      })
      setTimeout(() => setCopiedMetadata(false), 2000)
    } catch {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể copy metadata",
        duration: 2000,
      })
    }
  }

  const handleCopyPayload = async () => {
    if (!selectedLog?.payload) return

    try {
      await navigator.clipboard.writeText(JSON.stringify(selectedLog.payload, null, 2))
      setCopiedPayload(true)
      showToast({
        status: "success",
        title: "Đã copy",
        content: "Payload đã được copy vào clipboard",
        duration: 2000,
      })
      setTimeout(() => setCopiedPayload(false), 2000)
    } catch {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể copy payload",
        duration: 2000,
      })
    }
  }

  // Tính thời gian xử lý (ms)
  const getProcessingDuration = (createdAt: string, updatedAt: string): number => {
    const created = new Date(createdAt).getTime()
    const updated = new Date(updatedAt).getTime()
    return updated - created
  }

  // Format duration thành giây
  const formatDuration = (ms: number): string => {
    return (ms / 1000).toFixed(3) + "s"
  }

  return (
    <div className="flex h-[calc(100vh-102px)]">
      {/* 🧭 Cột trái */}
      <div className="flex flex-col bg-[#0e141b] text-[#d4d4d4] border-r border-[#2b3240] max-h-full w-[700px] flex-shrink-0">
        {/* 🔁 Thanh refetch */}
        <div className="bg-[#141a22] border-b border-[#2b3240] px-2 py-2 sticky top-0 z-20">
          {/* Search form */}
          <form onSubmit={handleFormSubmit} className="flex gap-2">
            <div className="flex-1 grid grid-cols-2 gap-2">
              <div>
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Tìm kiếm theo nội dung..."
                  defaultValue={search}
                  name="search"
                  className="w-full px-2.5 py-1.5 text-xs bg-[#1c222b] border border-[#2b3240] rounded 
                text-[#d4d4d4] placeholder-[#6b7280] 
                focus:outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc]
                transition-colors"
                />
              </div>
              <div>
                <input
                  ref={sourceInputRef}
                  type="text"
                  placeholder="Lọc theo source..."
                  defaultValue={source}
                  name="source"
                  className="w-full px-2.5 py-1.5 text-xs bg-[#1c222b] border border-[#2b3240] rounded 
                text-[#d4d4d4] placeholder-[#6b7280] 
                focus:outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc]
                transition-colors"
                />
              </div>
              <div>
                <input
                  ref={eventInputRef}
                  type="text"
                  placeholder="Lọc theo event..."
                  defaultValue={event}
                  name="event"
                  className="w-full px-2.5 py-1.5 text-xs bg-[#1c222b] border border-[#2b3240] rounded 
                text-[#d4d4d4] placeholder-[#6b7280] 
                focus:outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc]
                transition-colors"
                />
              </div>
              <div>
                <input
                  ref={eventsInputRef}
                  type="text"
                  placeholder="Lọc theo events..."
                  defaultValue={events}
                  name="events"
                  className="w-full px-2.5 py-1.5 text-xs bg-[#1c222b] border border-[#2b3240] rounded 
                text-[#d4d4d4] placeholder-[#6b7280] 
                focus:outline-none focus:border-[#007acc] focus:ring-1 focus:ring-[#007acc]
                transition-colors"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {/* Nút reload - reset và refetch từ page đầu */}
              <button
                type="button"
                onClick={handleReload}
                disabled={isFetching || isRefetching}
                className={clsx(
                  "h-[30px] w-[32px] rounded-sm relative",
                  isFetching || isRefetching
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-gray-50 hover:bg-gray-200",
                  "text-slate-700 font-semibold flex items-center justify-center",
                  "transition-colors",
                )}
                title="Reload lại dữ liệu từ đầu"
              >
                <LuRefreshCw
                  size={16}
                  className={clsx(isFetching || isRefetching ? "animate-spin" : "")}
                />
              </button>
              {/* Nút submit form */}
              <button
                type="submit"
                disabled={isFetching || isRefetching}
                className={clsx(
                  "h-[30px] w-[32px] rounded-sm relative",
                  isFetching || isRefetching
                    ? "bg-gray-300 cursor-not-allowed"
                    : "bg-gray-50 hover:bg-gray-200",
                  "text-slate-700 font-semibold flex items-center justify-center",
                  "transition-colors",
                )}
                title="Tìm kiếm (Enter)"
              >
                <LuSearch size={16} />
              </button>
            </div>
          </form>
        </div>

        {/* Bảng log */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overflow-x-hidden custom-scrollbar-thin"
        >
          {visibleLoading ? (
            <div className="text-center text-gray-400 py-10">Đang tải dữ liệu...</div>
          ) : !visibleLoading && !isFetching && !isLoading && logs.length === 0 ? (
            <div className="text-center text-gray-400 py-10">Không có log nào</div>
          ) : (
            <table className="min-w-full text-[0.75rem]">
              <thead className="bg-[#1c222b] sticky top-0 z-10">
                <tr>
                  <th className="px-2.5 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[120px] min-w-[120px]">
                    Ngày tạo
                  </th>
                  {/* <th className="px-2.5 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[110px] min-w-[110px]">
                    Ngày cập nhật
                  </th> */}
                  <th className="px-2.5 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[60px] min-w-[60px]">
                    <TbClock size={14} />
                  </th>
                  <th className="px-2.5 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[80px] min-w-[80px]">
                    Source
                  </th>
                  <th className="px-2.5 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[120px] min-w-[120px]">
                    Event
                  </th>
                  <th className="px-2.5 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[150px] min-w-[150px]">
                    Events
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className={`cursor-pointer transition-colors ${selectedLog?.id === log.id ? "bg-[#007acc33]" : "hover:bg-[#2a2d2e]"
                      }`}
                  >
                    <td className="px-2.5 py-1.5 text-[#cccccc]">
                      {formatDate(log.createdAt, "HH:mm:ss dd/MM/yyyy")}
                    </td>
                    {/* <td className="px-2.5 py-1.5 text-[#cccccc]">
                      {formatDate(log.updatedAt, "HH:mm:ss dd/MM/yyyy")}
                    </td> */}
                    <td className="px-2.5 py-1.5 text-[#cccccc]">
                      {(() => {
                        const duration = getProcessingDuration(log.createdAt, log.updatedAt)
                        const isLong = duration > 10000 // > 10s thì đỏ
                        return (
                          <span
                            className={clsx(
                              "flex items-center gap-1",
                              isLong ? "text-red-400" : "text-yellow-400",
                            )}
                            title={`Thời gian xử lý: ${formatDuration(duration)}`}
                          >
                            <TbClock size={14} />
                            <span className="text-xs">{formatDuration(duration)}</span>
                          </span>
                        )
                      })()}
                    </td>
                    <td className="px-2.5 py-1.5 truncate">
                      <span className="text-[#569cd6]">{log.source}</span>
                    </td>
                    <td className="px-2.5 py-1.5 text-[#e5e7eb] truncate">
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
                    <td className="px-2.5 py-1.5 text-[#e5e7eb] truncate">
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

        {/* Selected Log Info */}
        {selectedLog && (
          <div className="border-t border-[#2b3240] p-3 bg-[#141a22]">
            <div className="mb-2.5 flex justify-between items-center">
              <h4 className="text-[0.8rem] font-semibold text-[#cccccc] truncate">
                ID: {selectedLog.id}
              </h4>
              <h4 className="text-[0.8rem] font-semibold text-[#cccccc]">
                {formatDate(selectedLog.createdAt, "HH:mm:ss dd/MM/yyyy")}
              </h4>
            </div>
            {/* Events */}
            {selectedLog.metadata?.events && selectedLog.metadata.events.length > 0 && (
              <div className="mb-2.5">
                <h4 className="text-[0.8rem] font-medium text-[#cccccc] mb-1.5">Events:</h4>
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
              <div className="mb-2.5">
                <h4 className="text-[0.8rem] font-medium text-[#cccccc] mb-1.5">Descriptions:</h4>
                <div className="space-y-1.5">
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
          </div>
        )}
      </div>

      {/* 📜 Cột phải */}
      <div className="flex-1 bg-[#0e141b] text-[#d4d4d4] max-h-full flex flex-col overflow-hidden">
        {selectedLog ? (
          <div className="flex flex-col h-full">
            {/* Payload Section */}
            <div className="bg-[#1c222b] flex flex-col flex-1 border border-[#2b3240] rounded m-2 min-h-0 relative">
              <div className="p-2 flex items-center justify-between z-10 pointer-events-none border-b border-[#2b3240]">
                <h3 className="text-[0.8rem] font-semibold text-[#e5e7eb]">Payload</h3>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  className={clsx(
                    "flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors pointer-events-auto",
                    copiedPayload
                      ? "text-green-400 bg-green-500/20 hover:bg-green-500/30"
                      : "text-[#d4d4d4] hover:text-[#4fd1c5] hover:bg-[#2a2d2e]",
                  )}
                  title="Copy payload"
                >
                  {copiedPayload ? <TbCheck size={13} /> : <TbCopy size={13} />}
                  <span className="text-[0.7rem]">{copiedPayload ? "Đã copy" : "Copy"}</span>
                </button>
              </div>
              <pre className="p-2 flex-1 text-xs whitespace-pre-wrap break-all bg-[#1c222b] overflow-y-auto overflow-x-hidden custom-scrollbar-thin text-[#e5e7eb] min-h-0">
                {JSON.stringify(selectedLog.payload, null, 2)}
              </pre>
            </div>

            {/* Metadata Section */}
            {selectedLog.metadata && (
              <div className="bg-[#1c222b] flex flex-col flex-1 border border-[#2b3240] rounded m-2 mt-0 min-h-0 relative">
                <div className="p-2 flex items-center justify-between z-10 pointer-events-none border-b border-[#2b3240]">
                  <h3 className="text-[0.8rem] font-semibold text-[#e5e7eb]">Metadata</h3>
                  <button
                    type="button"
                    onClick={handleCopyMetadata}
                    className={clsx(
                      "flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors pointer-events-auto",
                      copiedMetadata
                        ? "text-green-400 bg-green-500/20 hover:bg-green-500/30"
                        : "text-[#d4d4d4] hover:text-[#4fd1c5] hover:bg-[#2a2d2e]",
                    )}
                    title="Copy metadata"
                  >
                    {copiedMetadata ? <TbCheck size={13} /> : <TbCopy size={13} />}
                    <span className="text-[0.7rem]">{copiedMetadata ? "Đã copy" : "Copy"}</span>
                  </button>
                </div>
                <pre className="p-2 flex-1 text-xs whitespace-pre-wrap break-all bg-[#1c222b] overflow-y-auto overflow-x-hidden custom-scrollbar-thin text-[#e5e7eb] min-h-0">
                  {JSON.stringify(selectedLog.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-gray-500 text-[0.75rem] text-center px-4">
              Chọn một log ở bên trái để xem chi tiết metadata và payload
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
