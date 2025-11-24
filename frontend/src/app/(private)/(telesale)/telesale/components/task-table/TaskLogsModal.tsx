"use client"

import React, { useEffect, useState } from "react"
import { getTaskLogs } from "@/features/telesales/services/telesales-task.service"
import { TelesalesTaskLog } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { LuLoader } from "react-icons/lu"
import clsx from "clsx"
import Modal from "@/components/common/modal/Modal"
import { useTelesalesModals } from "../../contexts/TelesalesModalsContext"

export default function TaskLogsModal() {
  const { activeLogsTask, closeLogsModal } = useTelesalesModals()
  const taskId = activeLogsTask?.id
  const [logs, setLogs] = useState<TelesalesTaskLog[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (taskId) loadLogs()
    else {
      setLogs([])
      setError(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId])

  const loadLogs = async () => {
    if (!taskId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getTaskLogs(taskId)
      setLogs(data)
    } catch (err: any) {
      setError(err?.message || "Không thể tải lịch sử xử lý")
    } finally {
      setLoading(false)
    }
  }

  const getActivityLabel = (log: TelesalesTaskLog): string => {
    if (log.fromStatus && log.toStatus) {
      return `Chuyển từ "${log.fromStatus.label}" → "${log.toStatus.label}"`
    }
    if (log.toStatus) return `Chuyển sang "${log.toStatus.label}"`
    if (log.fromStatus) return `Từ "${log.fromStatus.label}"`
    return log.activityType || "Thay đổi"
  }

  if (!activeLogsTask) {
    return null
  }

  return (
    <Modal
      isOpen={!!activeLogsTask}
      onClose={closeLogsModal}
      title={`Lịch sử xử lý · ${activeLogsTask.customerName || activeLogsTask.phone || ""}`}
    >
      <div className="min-w-[55vw] p-4 max-h-[70vh] overflow-y-auto custom-scrollbar">

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <LuLoader size={24} className="animate-spin text-primary" />
          <span className="ml-2 text-sm text-gray-600">Đang tải...</span>
        </div>
      ) : error ? (
        
        // Error
        <div className="text-center py-10">
          <p className="text-red-600 text-sm">{error}</p>
          <button
            onClick={loadLogs}
            className="mt-4 px-4 py-2 text-sm bg-primary text-white rounded hover:bg-primary-dark transition"
          >
            Thử lại
          </button>
        </div>

      ) : logs.length === 0 ? (
        // Empty
        <div className="text-center py-10">
          <p className="text-gray-500 text-sm">Chưa có lịch sử xử lý</p>
        </div>
      ) : (
        // Timeline UI
        <div className="relative pl-6 space-y-5">

          {/* Timeline line */}
          <div className="absolute left-2 top-0 bottom-0 w-[2px] bg-gray-200"></div>

          {logs.map((log) => (
            <div key={log.id} className="relative">

              {/* Dot */}
              <div
                className={clsx(
                  "absolute left-0 top-1 w-3 h-3 rounded-full border-2",
                  log.isScheduler
                    ? "bg-blue-200 border-blue-500"
                    : "bg-white border-gray-400"
                )}
              ></div>

              {/* Card */}
              <div
                className={clsx(
                  "ml-6 p-3 rounded-md border transition",
                  log.isScheduler
                    ? "bg-blue-50 border-blue-200"
                    : "bg-white border-gray-200"
                )}
              >
                <div className="flex items-start justify-between">

                  <span
                    className={clsx(
                      "text-sm font-semibold",
                      log.isScheduler ? "text-blue-700" : "text-gray-800"
                    )}
                  >
                    {getActivityLabel(log)}
                  </span>

                  {log.isScheduler && (
                    <span className="text-[10px] px-2 py-0.5 bg-blue-200 text-blue-800 rounded-full">
                      Tự động
                    </span>
                  )}
                </div>

                {/* Description */}
                {log.description && (
                  <p className="text-xs text-gray-600 mt-1">
                    {log.description}
                  </p>
                )}

                {/* Meta */}
                <div className="flex items-center gap-4 mt-2 text-[11px] text-gray-500">
                  {log.user && (
                    <span>
                      Bởi:{" "}
                      {log.user.fullName ||
                        log.user.username ||
                        "N/A"}
                    </span>
                  )}
                  <span>
                    {formatDate(log.createdAt, "HH:mm dd/MM/yyyy")}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </Modal>
  )
}
