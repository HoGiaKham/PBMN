"use client"

import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { memo } from "react"
import { LuPackage, LuPhone, LuUser } from "react-icons/lu"

interface ConversationTasksListProps {
  tasks: TelesalesTask[]
  loading: boolean
}

const TaskItem = memo(({ task }: { task: TelesalesTask }) => {
  const statusLabel = task.status?.label || "Chưa có trạng thái"
  const actionLabel = task.action?.label || "Chưa có hành động"
  const assignedUserName =
    task.assignedUser?.fullName || task.assignedUser?.username || "Chưa phân công"

  return (
    <div className="border-b border-line last:border-b-0">
      <div className="p-3 space-y-2">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold text-slate-900">#{task.id.slice(-8)}</span>
              {task.isComplete && (
                <span className="px-1.5 py-0.5 text-[0.7rem] font-medium bg-green-100 text-green-700 rounded">
                  Hoàn tất
                </span>
              )}
              {task.isPendingInteraction && (
                <span className="px-1.5 py-0.5 text-[0.7rem] font-medium bg-yellow-100 text-yellow-700 rounded">
                  Chờ tương tác
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Customer Info */}
        <div className="space-y-1.5">
          {task.customerName && (
            <div className="flex items-center gap-2 text-[0.8rem]">
              <LuUser className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
              <span className="text-slate-700 truncate">{task.customerName}</span>
            </div>
          )}
          {task.phone && (
            <div className="flex items-center gap-2 text-[0.8rem]">
              <LuPhone className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
              <span className="text-slate-700">{task.phone}</span>
            </div>
          )}
        </div>

        {/* Status and Action */}
        <div className="flex flex-wrap gap-2 pt-1">
          <div className="px-2 py-1 bg-slate-100 rounded text-[0.75rem] text-slate-700">
            <span className="font-medium">Trạng thái:</span> {statusLabel}
          </div>
          {task.action && (
            <div className="px-2 py-1 bg-blue-50 rounded text-[0.75rem] text-blue-700">
              <span className="font-medium">Hành động:</span> {actionLabel}
            </div>
          )}
        </div>

        {/* Assigned User */}
        <div className="text-[0.75rem] text-slate-600">
          <span className="font-medium">Người phụ trách:</span> {assignedUserName}
        </div>

        {/* Order Info */}
        {task.order && (
          <div className="flex items-center gap-2 pt-1 border-t border-line border-dashed">
            <LuPackage className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
            <span className="text-[0.75rem] text-slate-700">
              Đơn hàng: <span className="font-semibold">#{task.order.orderNumber}</span>
            </span>
          </div>
        )}

        {/* Metadata Info */}
        {task.metadata && (
          <div className="pt-1 border-t border-line border-dashed">
            <div className="text-[0.75rem] text-slate-500 space-y-0.5">
              {task.metadata.providerName && (
                <div>
                  <span className="font-medium">Nguồn:</span> {task.metadata.providerName}
                </div>
              )}
              {task.metadata.channelId && (
                <div>
                  <span className="font-medium">Channel:</span>{" "}
                  {task.metadata.channelId.slice(0, 8)}...
                </div>
              )}
            </div>
          </div>
        )}

        {/* Created At */}
        <div className="text-[0.7rem] text-slate-400 pt-1">
          {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
        </div>
      </div>
    </div>
  )
})

TaskItem.displayName = "TaskItem"

const ConversationTasksList = memo(({ tasks, loading }: ConversationTasksListProps) => {
  if (loading) {
    return (
      <div className="p-4">
        <p className="text-[0.85rem] text-slate-400">Đang tải...</p>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-8">
        <LuPackage className="w-12 h-12 text-slate-300 mx-auto mb-2" />
        <p className="text-[0.85rem] text-slate-400 font-semibold">Chưa có tác nghiệp</p>
      </div>
    )
  }

  return (
    <div className="p-3 space-y-2">
      <div className="flex items-center gap-2 mb-3">
        <h5 className="text-[0.85rem] font-semibold">Tác nghiệp ({tasks.length})</h5>
      </div>
      <div className="space-y-0">
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} />
        ))}
      </div>
    </div>
  )
})

ConversationTasksList.displayName = "ConversationTasksList"

export default ConversationTasksList
