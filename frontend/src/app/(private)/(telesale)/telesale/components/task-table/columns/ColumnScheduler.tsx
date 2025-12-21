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
  disabled?: boolean
}

function ColumnScheduler({ task, userSettings, onTaskUpdated, disabled = false }: ColumnSchedulerProps) {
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
      actionType: scheduler.actionType,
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
            const isTimeAction = info.actionType === "time"
            const isOrderStatusAction = info.actionType === "order_status"
            const isDisabled = isExecuting || !isTimeAction

            // Nếu disabled, chỉ hiển thị text, không hiển thị button
            if (disabled) {
              return (
                <div
                  key={idx}
                  className={clsx(
                    "flex items-center gap-2 text-[0.715rem] rounded px-2 py-1",
                    "text-slate-500 bg-gray-100 border border-gray-200",
                  )}
                >
                  {info.time && (
                    <div className={clsx(
                      "font-semibold whitespace-nowrap",
                      isTimeAction && "text-slate-600",
                      isOrderStatusAction && "text-slate-600",
                    )}>
                      {formatDate(info.time, "HH:mm dd/MM")}
                    </div>
                  )}
                  {isOrderStatusAction && (
                    <div className="font-semibold text-slate-600 whitespace-nowrap">
                      Đơn hàng
                    </div>
                  )}
                  <MdChevronRight 
                    size={16} 
                    className="inline-flex text-slate-500"
                  />
                  <div className="truncate font-semibold text-slate-600">
                    {info.targetStatusLabel}
                  </div>
                </div>
              )
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => isTimeAction && handleExecuteScheduledAction(info.jobId)}
                disabled={isDisabled}
                className={clsx(
                  "flex items-center gap-2 text-[0.715rem] rounded px-2 py-1",
                  "transition-colors disabled:cursor-not-allowed",
                  isTimeAction ? "cursor-pointer" : "cursor-default",
                  "outline-none",
                  // Time action - màu vàng
                  isTimeAction && [
                    "text-slate-700 bg-yellow-50 border border-yellow-200 hover:bg-yellow-100 hover:border-yellow-300",
                  ],
                  // Order status action - màu xanh
                  isOrderStatusAction && [
                    "text-slate-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:border-blue-300",
                  ],
                )}
                title={isTimeAction
                  ? `Click để thực thi ngay: Chuyển sang "${info.targetStatusLabel}" (Dự kiến: ${formatDate(info.time, "HH:mm dd/MM/yyyy")})`
                  : undefined
                }
              >
                {info.time &&
                  <div className={clsx(
                    "font-semibold whitespace-nowrap",
                    isTimeAction && "text-yellow-900",
                    isOrderStatusAction && "text-blue-900",
                  )}>
                    {isExecuting ? "Đang xử lý..." : formatDate(info.time, "HH:mm dd/MM")}
                  </div>
                }
                {isOrderStatusAction && (
                  <div className="font-semibold text-blue-900 whitespace-nowrap">
                    Đơn hàng
                  </div>
                )}
                <MdChevronRight 
                  size={16} 
                  className={clsx(
                    "inline-flex",
                    isTimeAction && "text-yellow-900",
                    isOrderStatusAction && "text-blue-900",
                  )} 
                />
                <div className={clsx(
                  "truncate font-semibold",
                  isTimeAction && "text-yellow-900",
                  isOrderStatusAction && "text-blue-900",
                )}>
                  {info.targetStatusLabel}
                </div>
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

