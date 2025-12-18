import React, { useCallback, useMemo, useState } from "react"
import { MdChevronRight } from "react-icons/md"
import clsx from "clsx"
import { formatDate } from "@/lib/server"
import { executeScheduledActionImmediately } from "@/features/telesales/services/telesales-task.service"
import { showToast } from "@/components/common/ToastMessage"
import type { TelesalesTask } from "@/features/telesales/types"
import type { TelesalesUserSettings } from "@/features/telesales/types"

interface ColumnSchedulerProps {
  task: TelesalesTask
  userSettings?: TelesalesUserSettings | null
  onTaskUpdated?: (task: TelesalesTask) => void
}

function ColumnScheduler({ task, userSettings, onTaskUpdated }: ColumnSchedulerProps) {
  const [executingSchedulerId, setExecutingSchedulerId] = useState<string | null>(null)

  const getStatusLabel = useCallback(
    (statusId: string): string => {
      if (!userSettings?.statuses) return statusId
      const status = userSettings.statuses.find((s) => s.id === statusId)
      return status?.label || statusId
    },
    [userSettings?.statuses],
  )

  const schedulerInfo = useMemo(() => {
    if (!task.schedulerMetadata || task.schedulerMetadata.length === 0) {
      return []
    }
    return task.schedulerMetadata.map((scheduler) => ({
      jobId: scheduler.jobId,
      time: scheduler.time,
      targetStatusLabel: getStatusLabel(scheduler.targetStatusId),
      targetStatusId: scheduler.targetStatusId,
    }))
  }, [task.schedulerMetadata, getStatusLabel])

  const handleExecuteScheduledAction = useCallback(
    async (jobId: string) => {
      if (executingSchedulerId) return

      try {
        setExecutingSchedulerId(jobId)
        const updatedTask = await executeScheduledActionImmediately(task.id, jobId)
        onTaskUpdated?.(updatedTask)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã thực thi scheduled action",
          content: "Đã thực thi scheduled action thành công",
        })
      } catch {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể thực thi scheduled action",
          content: "Vui lòng thử lại sau",
        })
      } finally {
        setExecutingSchedulerId(null)
      }
    },
    [executingSchedulerId, task.id, onTaskUpdated],
  )

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {schedulerInfo.length > 0 ? (
        <div className="flex flex-col gap-1">
          {schedulerInfo.map((info, idx) => {
            const isExecuting = executingSchedulerId === info.jobId
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleExecuteScheduledAction(info.jobId)}
                disabled={isExecuting}
                className={clsx(
                  "flex items-center gap-2 text-[0.7rem] text-slate-700 bg-blue-50 border border-blue-200 rounded px-2 py-1",
                  "hover:bg-blue-100 hover:border-blue-300 transition-colors",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                  "cursor-pointer outline-none",
                )}
                title={`Click để thực thi ngay: Chuyển sang "${info.targetStatusLabel}" (Dự kiến: ${formatDate(info.time, "HH:mm dd/MM/yyyy")})`}
              >
                <div className="font-medium text-blue-900 whitespace-nowrap">
                  {isExecuting ? "Đang xử lý..." : formatDate(info.time, "HH:mm dd/MM")}
                </div>
                <MdChevronRight size={16} className="inline-flex text-blue-900" />
                <div className="text-blue-800 truncate">{info.targetStatusLabel}</div>
              </button>
            )
          })}
        </div>
      ) : (
        <span className="text-xs text-slate-400">-</span>
      )}
    </td>
  )
}

export default React.memo(ColumnScheduler)

