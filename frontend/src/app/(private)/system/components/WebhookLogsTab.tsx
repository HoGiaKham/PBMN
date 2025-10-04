"use client"

import { useWebhookLogsInfiniteQuery } from "@/hooks/queries/infinite/useWebhookLogsInfiniteQuery"
 import { useMemo } from "react"

export default function WebhookLogsTab() {
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useWebhookLogsInfiniteQuery({ limit: 50 })

  const logs = useMemo(() => {
    return data?.pages.flatMap((p) => p.data) ?? []
  }, [data])

  return (
    <div>
      <h2 className="text-lg font-semibold mb-4">Webhook Logs</h2>

      {isLoading ? (
        <div className="text-center text-gray-500 py-10">Đang tải dữ liệu...</div>
      ) : logs.length === 0 ? (
        <div className="text-center text-gray-500 py-10">Không có log nào</div>
      ) : (
        <div className="overflow-x-auto border rounded-md">
          <table className="min-w-full divide-y divide-line text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">ID</th>
                <th className="px-4 py-2 text-left font-semibold">Source</th>
                <th className="px-4 py-2 text-left font-semibold">Event</th>
                <th className="px-4 py-2 text-left font-semibold">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2 font-medium">{log.id}</td>
                  <td className="px-4 py-2">{log.source}</td>
                  <td className="px-4 py-2">{log.event ?? "-"}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {new Date(log.createdAt).toLocaleString("vi-VN")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {hasNextPage && (
            <div className="p-4 text-center">
              <button
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="px-4 py-2 bg-blue-500 text-white rounded-md disabled:opacity-50"
              >
                {isFetchingNextPage ? "Đang tải..." : "Tải thêm"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
