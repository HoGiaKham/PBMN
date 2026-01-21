"use client"

import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { TelesalesTaskSourceType, TelesalesTaskSourceTypeLabels } from "@/lib/shared/enums"
import clsx from "clsx"

interface TaskCardProps {
  task: TelesalesTask
}

export default function TaskCard({ task }: TaskCardProps) {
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
    <div className="bg-white border border-line rounded-df p-3 hover:shadow transition-shadow relative overflow-hidden">
      {/* Thanh màu vàng bên trái khi pending */}
      {task.isPendingInteraction ? (
        <div className="absolute left-1 top-1 bottom-1 w-1.5 rounded-full bg-red-700" />
      ) : (
        <div className="absolute left-1 top-1 bottom-1 w-1.5 rounded-full bg-green-700" />
      )}

      <div className="grid grid-cols-[1fr_1fr_2fr_1fr_1fr_1fr] pl-2">
        {/* Customer Info */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <label className="text-[0.775rem] font-medium text-slate-500 block">Khách hàng</label>
            <div className="text-[0.775rem] font-semibold text-slate-900 truncate">
              {task.customerName || "-"}
            </div>
            <div className="text-[0.775rem] font-semibold text-blue-800 truncate">
              {TelesalesTaskSourceTypeLabels[task.sourceType as TelesalesTaskSourceType] || "-"}
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <label className="text-[0.775rem] font-medium text-slate-500 block">
              Số điện thoại
            </label>
            <div className="text-[0.775rem] text-blue-800 font-semibold">{task.phone || "-"}</div>
          </div>
        </div>

        {/* Source & Flow */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <label className="text-[0.775rem] font-medium text-slate-500 block">
              Nguồn dữ liệu: {getFlowName()}
            </label>
            {providerName !== "-" && (
              <div className="text-[0.775rem] text-blue-800 font-semibold">{providerName}</div>
            )}
            <div className="text-[0.775rem] text-slate-600 font-semibold truncate">
              Nhân viên quảng cáo:{" "}
              <span className="text-red-800 font-semibold">{task.adsUser?.fullName || "-"}</span>
            </div>
          </div>
        </div>

        {/* Assignee & Group */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <div className="space-y-1">
              <label className="text-[0.775rem] font-medium text-slate-500 block">
                Nhân viên xử lý
              </label>
              <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
                {getAssigneeName()}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[0.775rem] font-medium text-slate-500 block">Nhóm</label>
              <div className="text-[0.775rem] text-slate-690000 font-semibold truncate">
                {getGroupName()}
              </div>
            </div>
          </div>
        </div>

        {/* Status & Dates */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <div>
              <label className="text-[0.775rem] font-medium text-slate-500 flex items-center gap-1">
                Trạng thái:
                <span
                  className={clsx(
                    "text-[0.775rem] font-semibold",
                    task.isPendingInteraction ? "text-red-800" : "text-green-800",
                  )}
                >
                  {getStatusLabel()}
                </span>
              </label>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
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
        </div>
      </div>
    </div>
  )
}
