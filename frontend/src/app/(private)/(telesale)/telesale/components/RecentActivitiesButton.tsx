"use client"

import { useEffect, useRef, useState } from "react"
import { getUserRecentActivities } from "@/features/telesales/services/telesales-task.service"
import type { TelesalesTaskLog } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { LuLoader } from "react-icons/lu"
import clsx from "clsx"
import { createPortal } from "react-dom"

interface RecentActivitiesButtonProps {
  className?: string
}

export default function RecentActivitiesButton({
  className,
}: RecentActivitiesButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [logs, setLogs] = useState<TelesalesTaskLog[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, right: 0, width: 0 })

  useEffect(() => {
    if (isOpen && logs.length === 0 && !loading) {
      loadActivities()
    }
  }, [isOpen])

  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setPosition({
        top: rect.top - 8, // 8px padding above
        right: window.innerWidth - rect.right, // Distance from right edge
        width: Math.max(rect.width, 500), // Min width 500px
      })
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [isOpen])

  const loadActivities = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getUserRecentActivities(20)
      setLogs(data)
    } catch (err: any) {
      setError(err?.message || "Không thể tải hoạt động gần đây")
    } finally {
      setLoading(false)
    }
  }

  const getActivityLabel = (log: TelesalesTaskLog): string => {
    if (log.fromStatus && log.toStatus) {
      return `Chuyển từ "${log.fromStatus.label}" sang "${log.toStatus.label}"`
    }
    if (log.toStatus) return `Chuyển sang "${log.toStatus.label}"`
    if (log.fromStatus) return `Từ "${log.fromStatus.label}"`
    return log.activityType || "Thay đổi"
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        tabIndex={-1}
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "outline-none flex items-center gap-1.5 px-3 py-2 border border-line bg-white text-slate-800 rounded-df transition-colors font-semibold shadow-sm text-[0.8rem]",
          isOpen && "bg-slate-50",
          className,
        )}
      >
        <span>Hoạt động gần đây</span>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed z-[9999] bg-white border border-line rounded-md shadow-lg max-h-[600px] overflow-hidden flex flex-col"
            style={{
              top: `${position.top}px`,
              right: `${position.right}px`,
              width: `${position.width}px`,
              transform: "translateY(-100%)",
            }}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-line bg-slate-50">
              <h3 className="text-sm font-semibold text-slate-800">
                Hoạt động gần đây
              </h3>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <LuLoader size={24} className="animate-spin text-primary" />
                  <span className="ml-2 text-sm text-gray-600">Đang tải...</span>
                </div>
              ) : error ? (
                <div className="text-center py-10 px-4">
                  <p className="text-red-600 text-sm mb-4">{error}</p>
                  <button
                    onClick={loadActivities}
                    className="px-4 py-2 text-sm bg-primary text-white rounded hover:bg-primary-hover transition"
                  >
                    Thử lại
                  </button>
                </div>
              ) : logs.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-gray-500 text-sm">Chưa có hoạt động nào</p>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="px-4 py-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={clsx(
                                "text-sm font-medium",
                                log.isScheduler
                                  ? "text-blue-700"
                                  : "text-slate-800",
                              )}
                            >
                              {getActivityLabel(log)}
                            </span>
                            {log.isScheduler && (
                              <span className="inline-block px-2 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">
                                Tự động
                              </span>
                            )}
                          </div>
                          {log.description && (
                            <p className="text-xs text-slate-600 mb-1">
                              {log.description}
                            </p>
                          )}
                          {log.task && (
                            <p className="text-xs text-slate-500">
                              {log.task.customerName && (
                                <span>Khách hàng: {log.task.customerName}</span>
                              )}
                              {log.task.customerName && log.task.phone && " • "}
                              {log.task.phone && <span>SĐT: {log.task.phone}</span>}
                              {!log.task.customerName && !log.task.phone && "Task: N/A"}
                            </p>
                          )}
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="text-xs text-slate-500 whitespace-nowrap">
                            {formatDate(log.createdAt, "HH:mm dd/MM/yyyy")}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

