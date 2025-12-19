import React, { useCallback, useState } from "react"
import { MdSchedule, MdUndo } from "react-icons/md"
import clsx from "clsx"
import { revertToPreviousStatus } from "@/features/telesales/services/telesales-task.service"
import { showToast } from "@/components/common/ToastMessage"
import type { TelesalesTask } from "@/features/telesales/types"

interface ColumnStatusProps {
  task: TelesalesTask
  onOpenLogsModal: (taskId: string) => void
  onTaskUpdated?: (task: TelesalesTask) => void
  disabled?: boolean
}

function ColumnStatus({ task, onOpenLogsModal, onTaskUpdated, disabled = false }: ColumnStatusProps) {
  const [isReverting, setIsReverting] = useState(false)

  const handleRevertToPreviousStatus = useCallback(async () => {
    if (isReverting || !task.previousStatusId) return

    try {
      setIsReverting(true)
      const updatedTask = await revertToPreviousStatus(task.id)
      onTaskUpdated?.(updatedTask)
      showToast({
        type: "SUCCESS",
        status: "success",
        title: "Đã quay lại trạng thái trước đó",
        content: "Đã quay lại trạng thái trước đó thành công",
      })
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể quay lại trạng thái trước đó",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setIsReverting(false)
    }
  }, [isReverting, task.id, task.previousStatusId, onTaskUpdated])

  return (
    <td className="px-2 py-2 border-b border-line align-top relative">
      <div className="flex flex-col gap-1">
        <span
          className={clsx(
            "font-semibold text-[0.825rem]",
            task.isPendingInteraction ? "text-red-700" : "text-slate-700",
          )}
        >
          {task.status?.label || "-"}
        </span>
        {task.isPendingInteraction && (
          <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-red-700">
            * Chưa tương tác
          </span>
        )}
        {task.isComplete && (
          <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-emerald-700">
            Đã hoàn tất
          </span>
        )}
        {task.previousStatusId && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (!disabled) {
                handleRevertToPreviousStatus()
              }
            }}
            disabled={isReverting || disabled}
            className={clsx(
              "inline-flex items-center gap-1 text-[0.7rem] font-semibold transition-colors",
              disabled
                ? "text-gray-400 cursor-not-allowed"
                : "text-blue-700 hover:text-blue-800",
              "disabled:cursor-not-allowed",
            )}
            title={disabled
              ? "Task đã bị khóa"
              : `Quay lại trạng thái: ${task.previousStatus?.label || task.previousStatusId}`
            }
          >
            <MdUndo size={12} />
            {isReverting ? "Đang xử lý..." : "Quay lại"}
          </button>
        )}
      </div>
      <div className="flex absolute top-1 right-1 gap-1 z-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (!disabled) {
              onOpenLogsModal(task.id)
            }
          }}
          disabled={disabled}
          className={disabled
            ? "outline-none flex items-center justify-center text-gray-300 cursor-not-allowed p-0.5"
            : "outline-none flex items-center justify-center text-gray-400 hover:text-primary transition-colors p-0.5"
          }
          title={disabled ? "Task đã bị khóa" : "Xem lịch sử xử lý"}
        >
          <MdSchedule size={14} />
        </button>
      </div>
    </td>
  )
}

export default React.memo(ColumnStatus)

