import { showToast } from "@/components/common/ToastMessage"
import { revertToPreviousStatus } from "@/features/telesales/services/telesales-task.service"
import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import React, { useCallback, useState } from "react"
import { IoMdArrowBack } from "react-icons/io"
import { LuCircleCheckBig, LuClipboardMinus, LuInfo } from "react-icons/lu"
import { MdSchedule } from "react-icons/md"

interface ColumnStatusProps {
  task: TelesalesTask
  onOpenLogsModal: (taskId: string) => void
  onTaskUpdated?: (task: TelesalesTask) => void
  disabled?: boolean
}

function ColumnStatus({
  task,
  onOpenLogsModal,
  onTaskUpdated,
  disabled = false,
}: ColumnStatusProps) {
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
      <div className="flex flex-col gap-2">
        <span
          className={clsx(
            "font-semibold text-[0.825rem] flex items-center gap-1.5",
            task.isPendingInteraction && "text-red-700",
            task.isComplete && "text-emerald-700",
            !task.isPendingInteraction && !task.isComplete && "text-slate-700",
          )}
        >
          {task.isPendingInteraction && (
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-red-700">
              <LuInfo className="w-[14px] h-[14px]" />
            </span>
          )}
          {task.isComplete && (
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-emerald-700">
              <LuCircleCheckBig className="w-[14px] h-[14px]" />
            </span>
          )}
          {!task.isPendingInteraction && !task.isComplete && (
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold">
              <LuClipboardMinus className="w-[14px] h-[14px]" />
            </span>
          )}
          {task.status?.label || "-"}
        </span>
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
              disabled ? "text-gray-400 cursor-not-allowed" : "text-blue-700 hover:text-blue-800",
              "disabled:cursor-not-allowed",
            )}
            title={
              disabled
                ? "Task đã bị khóa"
                : `Quay lại trạng thái: ${task.previousStatus?.label || task.previousStatusId}`
            }
          >
            <IoMdArrowBack />
            {isReverting ? "Đang xử lý..." : `Quay lại ${task.previousStatus?.label}`}
          </button>
        )}
        {task.orderCreatedAt && (
          <span className="text-[0.7rem] font-semibold text-slate-700">
            {formatDate(task.orderCreatedAt)}
          </span>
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
          className={
            disabled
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
