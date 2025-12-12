"use client"

import type { Order } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { memo, useMemo } from "react"
import Badge from "@/components/common/Badge"
import clsx from "clsx"
import { LuPackage, LuPhone, LuUser } from "react-icons/lu"

interface ConversationTasksListProps {
  tasks: TelesalesTask[]
  orders?: Order[]
  loading: boolean
}

const TaskItem = memo(({ task, orders }: { task: TelesalesTask; orders?: Order[] }) => {
  const statusLabel = task.status?.label || "Chưa có trạng thái"
  const assignedUserName =
    task.assignedUser?.fullName || task.assignedUser?.username || "Chưa phân công"

  // Tìm order từ orders list dựa trên task.orderId
  const orderFromList = useMemo(() => {
    if (!task.orderId || !orders) return null
    return orders.find((o) => o.id === task.orderId) || null
  }, [task.orderId, orders])

  // Ưu tiên orderNumber từ orders list, fallback sang task.order
  const orderNumber = orderFromList?.orderNumber || task.order?.orderNumber

  return (
    <div
      className={clsx(
        "border mb-2 rounded-md bg-white transition-colors",
        task.isPendingInteraction
          ? "border-yellow-300 bg-yellow-50/30"
          : "border-line",
      )}
    >
      <div className="p-2.5 space-y-1.5">
        {/* Header: Status badges và flags */}
        <div className="flex items-center justify-between gap-1.5">
          <Badge colorClasses="bg-slate-50 text-slate-700 ring-1 ring-slate-200">
            {statusLabel}
          </Badge>
          <div className="flex items-center gap-1.5">
            {task.isComplete && (
              <span className="px-1.5 py-0.5 text-[0.65rem] font-medium bg-green-100 text-green-700 rounded">
                Hoàn tất
              </span>
            )}
            {task.isPendingInteraction && (
              <span className="px-1.5 py-0.5 text-[0.65rem] font-medium bg-yellow-100 text-yellow-700 rounded">
                Chờ tương tác
              </span>
            )}
          </div>
        </div>

        {/* Customer Info - Grid 2 cột */}
        {(task.customerName || task.phone) && (
          <div className="grid grid-cols-2 gap-2 text-[0.75rem]">
            {task.customerName && (
              <div className="flex items-center gap-1.5 min-w-0">
                <LuUser className="w-3 h-3 text-slate-500 flex-shrink-0" />
                <span className="text-slate-900 truncate">{task.customerName}</span>
              </div>
            )}
            {task.phone && (
              <div className="flex items-center gap-1.5 min-w-0">
                <LuPhone className="w-3 h-3 text-slate-500 flex-shrink-0" />
                <span className="text-slate-900 truncate">{task.phone}</span>
              </div>
            )}
          </div>
        )}

        {/* User Info - Phụ trách */}
        <div className="text-[0.7rem] text-slate-600">
          <span className="font-medium">Phụ trách:</span> {assignedUserName}
        </div>

        {/* Order, Flow, Provider - Với background đậm hơn */}
        <div className="flex items-center gap-2 text-[0.7rem] flex-wrap">
          {orderNumber && (
            <div className="flex items-center gap-1 px-2 py-0.5 bg-blue-100 rounded border border-blue-300">
              <LuPackage className="w-3 h-3 text-blue-700 flex-shrink-0" />
              <span className="text-blue-800 font-semibold">#{orderNumber}</span>
            </div>
          )}
          {(task.flow?.name || task.metadata?.flowName) && (
            <div className="px-2 py-0.5 bg-purple-100 rounded border border-purple-300">
              <span className="text-purple-800 font-semibold truncate">
                {task.flow?.name || task.metadata?.flowName}
              </span>
            </div>
          )}
          {task.metadata?.providerName && (
            <div className="px-2 py-0.5 bg-indigo-100 rounded border border-indigo-300" title={task.metadata.providerName}>
              <span className="text-indigo-800 font-semibold truncate">
                {task.metadata.providerName}
              </span>
            </div>
          )}
        </div>

        {/* Created At và Updated By - Cuối cùng */}
        <div
          className={clsx(
            "text-[0.7rem] text-slate-400 space-y-0.5 pt-1 border-t border-dashed",
            task.isPendingInteraction ? "border-yellow-300" : "border-slate-300",
          )}
        >
          <div className="pt-2">Tạo: {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}</div>
          {task.updatedByUser && (
            <div>
              Cập nhật lần cuối bởi{" "}
              <span className="font-medium text-slate-500">
                {task.updatedByUser.fullName || task.updatedByUser.username || "N/A"}
              </span>
              {task.updatedAt && (
                <>
                  {" "}lúc {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

TaskItem.displayName = "TaskItem"

const ConversationTasksList = memo(({ tasks, orders, loading }: ConversationTasksListProps) => {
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
          <TaskItem key={task.id} task={task} orders={orders} />
        ))}
      </div>
    </div>
  )
})

ConversationTasksList.displayName = "ConversationTasksList"

export default ConversationTasksList
