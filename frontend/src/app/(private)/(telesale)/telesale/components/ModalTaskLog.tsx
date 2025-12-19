"use client"

import React, { useEffect, useState } from "react"
import { getTaskLogs } from "@/features/telesales/services/telesales-task.service"
import type { TelesalesTaskLog } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { LuLoader } from "react-icons/lu"
import clsx from "clsx"
import Modal from "@/components/common/modal/Modal"
import { useTelesalesModals } from "../contexts/TelesalesModalsContext"
import Button from "@/components/common/button/Button"

export default function ModalTaskLog() {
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
      title={`Lịch sử xử lý - ${activeLogsTask.customerName || ""} - ${activeLogsTask.phone || ""}`}
    >
      <div className="w-[60vw] h-[60vh] p-4 overflow-y-auto custom-scrollbar">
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
          // Table UI
          <div className="overflow-x-auto">
            <table className="w-full text-[0.725rem] border border-line">
              <thead>
                <tr className="border-b border-line">
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Thời gian</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Hoạt động</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Mô tả</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">
                    Người thực hiện
                  </th>
                  <th className="px-3 py-2 text-center font-semibold text-gray-700">Loại</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-line hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                      {formatDate(log.createdAt, "HH:mm dd/MM/yyyy")}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={clsx(
                          "text-sm",
                          log.isScheduler ? "text-blue-700 font-medium" : "text-gray-800",
                        )}
                      >
                        {getActivityLabel(log)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-600">{log.description || "-"}</td>
                    <td className="px-3 py-2 text-gray-600">
                      {log.user ? log.user.fullName || log.user.username || "N/A" : "-"}
                    </td>
                    <td className="px-3 py-2 text-center">
                      {log.isScheduler ? (
                        <span className="inline-block px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">
                          Tự động
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Thủ công</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="flex items-center justify-end gap-2 p-4 border-t border-line">
        <Button variant="outline" onClick={closeLogsModal}>
          Đóng
        </Button>
      </div>
    </Modal>
  )
}

