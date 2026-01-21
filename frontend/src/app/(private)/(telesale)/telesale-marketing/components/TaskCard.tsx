"use client"

import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { TelesalesTaskSourceType, TelesalesTaskSourceTypeLabels } from "@/lib/shared/enums"
import clsx from "clsx"
import ColumnNotesContent from "../../telesale/components/task-table/columns/ColumnNotesContent"
import { LuPencil } from "react-icons/lu"

interface TaskCardProps {
  task: TelesalesTask
  onOpenNotesModal?: (taskId: string) => void
  onEditAdsUser: () => void
}

export default function TaskCard({ task, onOpenNotesModal, onEditAdsUser }: TaskCardProps) {
  const getStatusLabel = (): string => {
    return task.status?.label || task.statusId || "Chưa có trạng thái"
  }

  const getFlowName = (): string => {
    return task.flow?.name || task.metadata?.flowName || "Không có nguồn"
  }

  const getGroupName = (): string => {
    return task.group?.name || "-"
  }

  const getAssigneeName = (): string => {
    if (task.assignedUser) {
      return task.assignedUser.fullName || task.assignedUser.username || "-"
    }
    return task.assignedUserId || "-"
  }

  const metadata = task.metadata as any
  const providerName = metadata?.providerName || "-"

  return (
    <tr
      className={clsx(
        "hover:bg-blue-50/30 transition-colors divide-x divide-line border-b border-line",
        "bg-white",
      )}
    >
      {/* Thanh màu bên trái khi pending (trạng thái TN) */}
      {task.isPendingInteraction ? (
        <td className="w-1.5 bg-red-700 p-0" />
      ) : (
        <td className="w-1.5 bg-green-700 p-0" />
      )}

      {/* Hành động */}
      <td className="px-2 py-2 align-top text-center">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEditAdsUser();
          }}
          className="p-1.5 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-600 hover:text-white transition-all shadow-sm border border-blue-100"
          title="Phân công nhân viên quảng cáo"
        >
          <LuPencil size={14} />
        </button>
      </td>

      {/* Loại TN */}
      <td className="px-2 py-2 align-top overflow-hidden">
        <div className="space-y-1 min-w-0">
          <div>
            <span
              className={clsx(
                "text-[0.775rem] font-semibold",
                task.isPendingInteraction ? "text-red-800" : "text-green-800",
              )}
            >
              {getStatusLabel()}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[0.775rem] text-slate-500">Ngày tạo:</span>
              <span className="text-[0.775rem] text-slate-600">
                {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[0.775rem] text-slate-500">Cập nhật lần cuối:</span>
              <span className="text-[0.775rem] text-slate-600">
                {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
              </span>
            </div>
          </div>
        </div>
      </td>

      {/* Nguồn dữ liệu */}
      <td className="px-2 py-2 align-top overflow-hidden">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
            {getFlowName()}
          </div>
          {providerName !== "-" && (
            <div className="text-[0.775rem] text-blue-800 font-semibold truncate">{providerName}</div>
          )}
          <div className="flex items-center gap-1.5">
             <span className="text-[0.775rem] text-slate-600 font-semibold">Nhân viên quảng cáo:</span>
             <span className={clsx("text-[0.775rem] font-semibold", task.adsUser ? "text-red-800" : "text-slate-400 italic")}>
                {task.adsUser?.fullName || "Chưa gán"}
             </span>
             
             <button
               onClick={(e) => {
                 e.stopPropagation();
                 onEditAdsUser();
               }}
               className="opacity-0 group-hover:opacity-100 p-1 hover:bg-blue-100 text-blue-600 rounded-md transition-all cursor-pointer"
               title="Đổi nhân viên quảng cáo"
             >
               <LuPencil size={12} />
             </button>
          </div>
        </div>
      </td>

      {/* Khách hàng */}
      <td className="px-2 py-2 align-top overflow-hidden">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] font-semibold text-slate-900 truncate">
            {task.customerName || "-"}
            <div className="text-[0.775rem] text-blue-800 font-semibold truncate">{task.phone || "-"}</div>
          </div>
          <div className="text-[0.775rem] font-semibold text-blue-800 truncate">
            {TelesalesTaskSourceTypeLabels[task.sourceType as TelesalesTaskSourceType] || "-"}
          </div>
        </div>
      </td>

      {/* Nhân viên xử lý */}
      <td className="px-2 py-2 align-top overflow-hidden">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
            {getAssigneeName()}
          </div>
          <div className="text-[0.775rem] text-slate-600 font-semibold truncate">
            Nhóm: {getGroupName()}
          </div>
        </div>
      </td>

      {/* Ghi chú TN */}
      <td className="px-2 py-2 border-b border-line align-top overflow-hidden">
        <div className="w-full min-w-0">
          <ColumnNotesContent
            notes={task.notes}
            onOpen={() => onOpenNotesModal?.(task.id)}
            disabled={false}
          />
        </div>
      </td>

      {/* Kết quả TN */}
      <td className="px-2 py-2 border-b border-line align-top overflow-hidden">
        <div className="space-y-1 min-w-0">
          <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
            {task.action?.label || "-"}
          </div>
        </div>
      </td>
    </tr>
  )
}
