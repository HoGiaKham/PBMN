import React, { useCallback, useMemo, useState } from "react"
import { MdChevronRight, MdPlayArrow, MdSchedule } from "react-icons/md"
import clsx from "clsx"
import { formatDate } from "@/lib/server"
import type { TelesalesTask } from "@/features/telesales/types"
import type { TelesalesUserSettings } from "@/features/telesales/types"

interface ColumnSchedulerProps {
  task: TelesalesTask
  userSettings?: TelesalesUserSettings | null
  onTaskUpdated?: (task: TelesalesTask) => void
  onExecuteScheduledAction?: (taskId: string, jobId: string) => Promise<void>
  onRescheduleScheduledAction?: (taskId: string, jobId: string, delayMs: number) => Promise<void>
  executingSchedulerId?: string | null
  reschedulingSchedulerId?: string | null
  disabled?: boolean
}

function ColumnScheduler({
  task,
  userSettings,
  onTaskUpdated,
  onExecuteScheduledAction,
  onRescheduleScheduledAction,
  executingSchedulerId: executingSchedulerIdProp = null,
  reschedulingSchedulerId: reschedulingSchedulerIdProp = null,
  disabled = false,
}: ColumnSchedulerProps) {
  const [rescheduleDelay, setRescheduleDelay] = useState<string>("")
  const [showRescheduleInput, setShowRescheduleInput] = useState<string | null>(null)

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
    (jobId: string, e?: React.MouseEvent) => {
      e?.stopPropagation()
      if (!onExecuteScheduledAction || executingSchedulerIdProp) return
      onExecuteScheduledAction(task.id, jobId)
    },
    [onExecuteScheduledAction, task.id, executingSchedulerIdProp],
  )

  const handleRescheduleScheduledAction = useCallback(
    (jobId: string, delayMs: number, e?: React.MouseEvent) => {
      e?.stopPropagation()
      if (!onRescheduleScheduledAction || reschedulingSchedulerIdProp) return

      if (!delayMs || delayMs < 1000) {
        return // Validation sẽ được handle ở component cha
      }

      onRescheduleScheduledAction(task.id, jobId, delayMs).then(() => {
        setShowRescheduleInput(null)
        setRescheduleDelay("")
      })
    },
    [onRescheduleScheduledAction, task.id, reschedulingSchedulerIdProp],
  )

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {schedulerInfo.length > 0 ? (
        <div className="flex flex-col gap-1">
          {schedulerInfo.map((info, idx) => {
            const isExecuting = executingSchedulerIdProp === info.jobId
            const isRescheduling = reschedulingSchedulerIdProp === info.jobId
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
              <div
                key={idx}
                className={clsx(
                  "flex items-center gap-1 text-[0.715rem] rounded px-2 py-1",
                  // Time action - màu vàng
                  isTimeAction && [
                    "text-slate-700 bg-yellow-50 border border-yellow-200",
                  ],
                  // Order status action - màu xanh
                  isOrderStatusAction && [
                    "text-slate-700 bg-blue-50 border border-blue-200",
                  ],
                )}
              >
                <div className="flex-1 flex items-center gap-1 min-w-0">
                  {info.time && (
                    <div
                      className={clsx(
                        "font-semibold whitespace-nowrap",
                        isTimeAction && "text-yellow-900",
                        isOrderStatusAction && "text-blue-900",
                      )}
                    >
                      {isExecuting ? "Đang xử lý..." : formatDate(info.time, "HH:mm dd/MM")}
                    </div>
                  )}
                  {isOrderStatusAction && (
                    <div className="font-semibold text-blue-900 whitespace-nowrap">
                      Đơn hàng
                    </div>
                  )}
                  <MdChevronRight
                    size={16}
                    className={clsx(
                      "inline-flex flex-shrink-0",
                      isTimeAction && "text-yellow-900",
                      isOrderStatusAction && "text-blue-900",
                    )}
                  />
                  <div
                    className={clsx(
                      "truncate font-semibold",
                      isTimeAction && "text-yellow-900",
                      isOrderStatusAction && "text-blue-900",
                    )}
                  >
                    {info.targetStatusLabel}
                  </div>
                </div>

                {/* Buttons cho time-based actions */}
                {isTimeAction && !disabled && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {/* Button thực thi ngay */}
                    <button
                      type="button"
                      onClick={(e) => handleExecuteScheduledAction(info.jobId, e)}
                      disabled={isExecuting || !!reschedulingSchedulerIdProp}
                      className={clsx(
                        "p-1 rounded transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        "hover:bg-yellow-100 active:bg-yellow-200",
                        "text-yellow-700",
                      )}
                      title="Thực thi ngay lập tức"
                    >
                      <MdPlayArrow size={16} />
                    </button>

                    {/* Button reschedule */}
                    {showRescheduleInput === info.jobId ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={rescheduleDelay}
                          onChange={(e) => setRescheduleDelay(e.target.value)}
                          placeholder="phút"
                          min="1"
                          className="w-12 px-1 py-0.5 text-xs border border-yellow-300 rounded focus:outline-none focus:ring-1 focus:ring-yellow-400"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              const minutes = parseInt(rescheduleDelay)
                              if (minutes && minutes > 0) {
                                handleRescheduleScheduledAction(
                                  info.jobId,
                                  minutes * 60 * 1000,
                                  e as any,
                                )
                              }
                            } else if (e.key === "Escape") {
                              setShowRescheduleInput(null)
                              setRescheduleDelay("")
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            const minutes = parseInt(rescheduleDelay)
                            if (minutes && minutes > 0) {
                              handleRescheduleScheduledAction(
                                info.jobId,
                                minutes * 60 * 1000,
                                e,
                              )
                            }
                          }}
                          disabled={!rescheduleDelay || isRescheduling}
                          className={clsx(
                            "px-1.5 py-0.5 text-xs rounded transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                            "bg-yellow-600 text-white hover:bg-yellow-700 active:bg-yellow-800",
                          )}
                          title="Xác nhận"
                        >
                          OK
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setShowRescheduleInput(null)
                            setRescheduleDelay("")
                          }}
                          className={clsx(
                            "px-1.5 py-0.5 text-xs rounded transition-colors",
                            "bg-gray-200 text-gray-700 hover:bg-gray-300 active:bg-gray-400",
                          )}
                          title="Hủy"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setShowRescheduleInput(info.jobId)
                          setRescheduleDelay("")
                        }}
                        disabled={isExecuting || !!reschedulingSchedulerIdProp}
                        className={clsx(
                          "p-1 rounded transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                          "hover:bg-yellow-100 active:bg-yellow-200",
                          "text-yellow-700",
                        )}
                        title="Reschedule thời gian thực thi"
                      >
                        <MdSchedule size={16} />
                      </button>
                    )}
                  </div>
                )}
              </div>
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

