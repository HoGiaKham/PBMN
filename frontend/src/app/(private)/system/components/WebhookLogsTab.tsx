"use client"

import { getWebhookLogs } from "@/features/webhook/services/webhook.service"
import { WEBHOOK_LOGS_KEY } from "@/lib/constants"
import { formatDate, queryClientParams } from "@/lib/server"
import { useInfiniteQuery } from "@tanstack/react-query"
import { useMemo, useRef, useState } from "react"

export default function WebhookLogsTab() {
  const {
    data,
    isLoading,
    isFetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useInfiniteQuery({
    ...queryClientParams,
    queryKey: [WEBHOOK_LOGS_KEY, { limit: 300 }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => getWebhookLogs({ page: pageParam, limit: 50 }),
    getNextPageParam: (lastPage) => {
      return lastPage.page < lastPage.total ? lastPage.page + 1 : undefined
    },
  })

  const logs = useMemo(() => {
    return data?.pages.flatMap((p) => p.data) ?? []
  }, [data])

  const [selectedLog, setSelectedLog] = useState<any>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    const { scrollTop, scrollHeight, clientHeight } = target

    if (scrollHeight - scrollTop - clientHeight < 100 && hasNextPage && !isFetchingNextPage) {
      fetchNextPage()
    }
  }

  return (
    <div className="flex">
      {/* 🧭 Cột trái */}
      <div className="w-2/3 flex flex-col bg-[#0e141b] text-[#d4d4d4] border border-[#2b3240] rounded-l-md max-h-[85vh]">
        {/* 🔁 Thanh refetch */}
        <div className="flex items-center justify-between bg-[#141a22] border-b border-[#2b3240] px-3 py-2 sticky top-0 z-20">
          <p className="text-sm font-semibold text-[#e5e7eb]">Webhook Logs</p>
          <button
            onClick={() => {
              scrollContainerRef.current?.scrollTo({ top: 0 })
              refetch()
            }}
            disabled={isFetching}
            className="text-xs px-3 py-1 rounded-sm 
      bg-[#007acc] hover:bg-[#005fa3] 
      text-white font-medium 
      transition-colors 
      disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isFetching ? "Đang tải..." : "Refetch"}
          </button>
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
                  <th className="px-3 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[100px]">
                    Severity
                  </th>
                  <th className="px-3 py-1.5 border-b border-[#2d2d2d] text-left font-semibold text-[#d4d4d4] w-[140px] min-w-[140px]">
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
                    className={`cursor-pointer transition-colors ${selectedLog?.id === log.id
                        ? "bg-[#007acc33]"
                        : "hover:bg-[#2a2d2e]"
                      }`}
                  >
                    <td className="px-3 py-1.5 font-medium">
                      <StatusBadge />
                    </td>
                    <td className="px-3 py-1.5 text-[#cccccc]">{formatDate(log.createdAt)}</td>
                    <td className="px-3 py-1.5 truncate">
                      <span className="inline-block mr-2 text-[#569cd6]">{log.source}</span>
                      <span className="text-[#4fd1c5] font-medium">{log.event}</span>
                    </td>
                    <td className="px-3 py-1.5 text-[#e5e7eb] truncate">
                      {log.payload?.description ?? "-"}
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
      <div className="w-1/3 border border-[#2b3240] border-l-0 rounded-r-md p-4 bg-[#0e141b] text-[#d4d4d4] max-h-[85vh] overflow-auto">
        {selectedLog ? (
          <>
            <p className="text-[0.8rem] mb-3 text-[#cccccc] whitespace-pre-wrap break-all">
              {selectedLog.payload?.description}
            </p>
            <pre className="text-xs whitespace-pre-wrap break-all bg-[#1c222b] border border-[#2b3240] rounded p-3 overflow-y-auto overflow-x-hidden max-h-[70vh] text-[#e5e7eb]">
              {JSON.stringify(selectedLog.payload, null, 2)}
            </pre>
          </>
        ) : (
          <div className="text-gray-500 text-sm text-center pt-10">
            Chọn một log ở bên trái để xem chi tiết payload
          </div>
        )}
      </div>
    </div>
  )
}

const StatusBadge = () => {
  return (
    <div className="relative flex items-center gap-2">
      <p className="h-[18px] w-[3px] bg-green-500 rounded-full"></p>
      <p className="text-green-400 font-semibold">INFO</p>
    </div>
  )
}
