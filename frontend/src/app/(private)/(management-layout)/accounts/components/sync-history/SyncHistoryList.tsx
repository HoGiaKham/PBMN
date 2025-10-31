"use client"

import { Account } from "@/features/account/types"
import {
  ChannelSyncLog,
  getSyncLogsByAccountId,
  getSyncStatistics,
} from "@/features/channel/services/channel-sync-log.service"
import { formatDate } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import clsx from "clsx"
import { useState } from "react"
import {
  LuTriangleAlert as AlertCircle,
  LuCircleCheck as CheckCircle,
  LuClock as Clock,
  LuCircleX as XCircle,
  LuLoader as Loader,
} from "react-icons/lu"

interface SyncHistoryListProps {
  account?: Account
}

export default function SyncHistoryList({ account }: SyncHistoryListProps) {
  const accountId = account?.id

  // Fetch sync logs
  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["channel-sync-logs", accountId],
    queryFn: () => (accountId ? getSyncLogsByAccountId(accountId, 50) : Promise.resolve([])),
    enabled: !!accountId,
    refetchInterval: 3000, // Fast refresh to see real-time progress
  })

  // Check if there are any processing logs
  const hasProcessing = logs.some((log: ChannelSyncLog) => log.status === "PROCESSING")

  // Fetch statistics
  const { data: stats } = useQuery({
    queryKey: ["channel-sync-statistics", accountId],
    queryFn: () => (accountId ? getSyncStatistics(accountId) : Promise.resolve(null)),
    enabled: !!accountId,
    refetchInterval: hasProcessing ? 5000 : 30000, // Faster refresh when processing
  })

  if (!accountId) {
    return (
      <div className="p-6 text-center text-slate-500">
        Chọn một tài khoản để xem lịch sử đồng bộ
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="text-base font-bold text-slate-900 px-4 py-3 border-b border-line bg-slate-100">
        Lịch sử đồng bộ
      </div>
      <div className="w-full p-4">
        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 mb-2">
            <StatCard
              label="Tổng lần sync"
              value={stats.totalSyncs}
              icon={<Clock className="w-5 h-5 text-blue-600" />}
            />
            <StatCard
              label="Thành công"
              value={stats.successfulSyncs}
              icon={<CheckCircle className="w-5 h-5 text-green-600" />}
            />
            <StatCard
              label="Thất bại"
              value={stats.failedSyncs}
              icon={<XCircle className="w-5 h-5 text-red-600" />}
            />
            <StatCard
              label="Lỗi một phần"
              value={stats.partialSyncs}
              icon={<AlertCircle className="w-5 h-5 text-orange-600" />}
            />
            <StatCard
              label="Đang xử lý"
              value={stats.processingSyncs}
              icon={<Loader className="w-5 h-5 text-blue-600 animate-spin" />}
              highlight={stats.processingSyncs > 0}
            />
          </div>
        )}

        {/* Logs Table */}
        <div className="border border-line rounded-lg overflow-hidden">
          <div className="overflow-x-auto h-[80vh] custom-scrollbar">
            <table className="w-full text-[0.8rem]">
              <thead className="bg-slate-100 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Thời gian</th>
                  <th className="px-4 py-3 text-left font-semibold">Trang</th>
                  <th className="px-4 py-3 text-center font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 text-right font-semibold">Thành công</th>
                  <th className="px-4 py-3 text-right font-semibold">Thất bại</th>
                  <th className="px-4 py-3 text-left font-semibold">Thông tin</th>
                </tr>
              </thead>
              <tbody>
                {logsLoading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Đang tải...
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      Chưa có lịch sử đồng bộ
                    </td>
                  </tr>
                ) : (
                  logs.map((log: ChannelSyncLog) => <LogRow key={log.id} log={log} />)
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  icon,
  highlight,
}: {
  label: string
  value: number
  icon: React.ReactNode
  highlight?: boolean
}) {
  return (
    <div
      className={clsx(
        "border rounded-df p-3.5 transition-colors",
        highlight ? "bg-blue-50 border-blue-200" : "bg-slate-50 border-line",
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[0.75rem] text-slate-600 font-medium">{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-bold text-slate-900">{value.toLocaleString()}</div>
    </div>
  )
}

function LogRow({ log }: { log: ChannelSyncLog }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <>
      <tr
        className={clsx(
          "border-b border-line hover:bg-slate-50 cursor-pointer transition-colors",
          expanded && "bg-slate-50",
        )}
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-3">
          <div className="text-[0.75rem] font-medium">{formatDate(log.createdAt)}</div>
          {log.startedAt && (
            <div className="text-[0.7rem] text-slate-500">
              Thời gian:{" "}
              {calculateDuration(log.startedAt, log.completedAt || new Date().toISOString())}
            </div>
          )}
        </td>
        <td className="px-4 py-3">
          <div className="font-medium">{log.channel?.providerName || "Unknown"}</div>
          <div className="text-[0.7rem] text-slate-500">ID: {log.channel?.providerId}</div>
        </td>
        <td className="px-4 py-3 text-center">
          <StatusBadge status={log.status} />
        </td>
        <td className="px-4 py-3 text-right">
          <span className="font-semibold text-green-800">{log.successCount || 0}</span>
        </td>
        <td className="px-4 py-3 text-right">
          <span className="font-semibold text-red-800">{log.failedCount || 0}</span>
        </td>
        <td className="px-4 py-3">
          <div className="text-[0.8rem] line-clamp-1">{log.message || "-"}</div>
        </td>
      </tr>

      {/* Expanded Details */}
      {expanded && (
        <tr className="bg-slate-50">
          <td colSpan={6} className="px-4 py-4">
            <div className="space-y-3 text-[0.8rem]">
              {log.errorMessage && (
                <div>
                  <span className="font-semibold text-red-700">Error: </span>
                  <span className="text-slate-700">{log.errorMessage}</span>
                </div>
              )}
              {log.httpStatusCode && (
                <div>
                  <span className="font-semibold">HTTP Status: </span>
                  <span className="text-slate-700">{log.httpStatusCode}</span>
                </div>
              )}
              {log.failedUrl && (
                <div>
                  <span className="font-semibold">Failed URL: </span>
                  <a
                    href={log.failedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline break-all"
                  >
                    {log.failedUrl}
                  </a>
                </div>
              )}
              {log.responseData && (
                <div>
                  <span className="font-semibold">Response Data: </span>
                  <pre className="text-[0.7rem] bg-slate-100 p-2 rounded mt-1 overflow-auto max-h-40">
                    {JSON.stringify(log.responseData, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function StatusBadge({ status }: { status: string }) {
  const config = {
    SUCCESS: { label: "Thành công", className: "bg-green-100 text-green-700" },
    FAILED: { label: "Thất bại", className: "bg-red-100 text-red-700" },
    PARTIAL: { label: "Lỗi một phần", className: "bg-orange-100 text-orange-700" },
    PROCESSING: { label: "Đang xử lý", className: "bg-blue-100 text-blue-700 animate-pulse" },
  }[status] || { label: status, className: "bg-slate-100 text-slate-700" }

  return (
    <span
      className={clsx(
        "px-3 py-1 rounded-full text-[0.75rem] font-semibold inline-flex items-center gap-1.5",
        config.className,
      )}
    >
      {status === "PROCESSING" && (
        <span className="inline-block w-1.5 h-1.5 bg-blue-600 rounded-full animate-ping" />
      )}
      {config.label}
    </span>
  )
}

function calculateDuration(start: string, end: string): string {
  const diff = new Date(end).getTime() - new Date(start).getTime()
  const seconds = Math.floor(diff / 1000)

  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}
