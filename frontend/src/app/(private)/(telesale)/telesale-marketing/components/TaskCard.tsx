"use client"

import React from "react"
import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import StatusBadge from "@/components/common/StatusBadge"
import clsx from "clsx"
import { LuClock } from "react-icons/lu"

interface TaskCardProps {
  task: TelesalesTask
}

export default function TaskCard({ task }: TaskCardProps) {
  const getStatusLabel = (): string => {
    return task.status?.label || task.statusId || "Chưa có trạng thái"
  }

  const getSourceTypeLabel = (sourceType?: string | null): string => {
    if (!sourceType) return "Không xác định"
    switch (sourceType) {
      case TelesalesTaskSourceType.FACEBOOK_PAGE:
        return "Facebook Page"
      case TelesalesTaskSourceType.HOTLINE:
        return "Hotline"
      case TelesalesTaskSourceType.LADI_PAGE:
        return "Ladi Page"
      default:
        return sourceType
    }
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
      {task.isPendingInteraction && (
        <div className="absolute left-1 top-1 bottom-1 w-1.5 rounded-full bg-yellow-700" />
      )}

      <div className="grid grid-cols-[1fr_1fr_2fr_1fr_1fr_1fr] pl-2">
        {/* Icon pending interaction */}
        <div className="flex-shrink-0 pt-1 hidden">
          {task.isPendingInteraction ? (
            <div className="w-8 h-8 rounded-full bg-yellow-700 flex items-center justify-center">
              <LuClock className="w-5 h-5 text-white" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-slate-400" />
            </div>
          )}
        </div>

        {/* Customer Info */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <label className="text-[0.775rem] font-medium text-slate-500 block">
              Khách hàng
            </label>
            <div className="text-[0.775rem] font-semibold text-slate-900 truncate">
              {task.customerName || "-"}
            </div>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <label className="text-[0.775rem] font-medium text-slate-500 block">
              Số điện thoại
            </label>
            <div className="text-[0.775rem] text-blue-800 font-semibold">
              {task.phone || "-"}
            </div>
          </div>
        </div>

        {/* Source & Flow */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <label className="text-[0.775rem] font-medium text-slate-500 block">
              Nguồn dữ liệu
            </label>
            {providerName !== "-" && (
              <div className="text-[0.775rem] text-blue-800 font-semibold">{providerName}</div>
            )}
            <div className="text-[0.775rem] text-slate-600 font-semibold truncate">{getFlowName()}</div>
          </div>
        </div>

        {/* Assignee & Group */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <div className="space-y-1">
              <label className="text-[0.775rem] font-medium text-slate-500 block">
                Người xử lý
              </label>
              <div className="text-[0.775rem] text-slate-900 font-semibold truncate">
                {getAssigneeName()}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[0.775rem] font-medium text-slate-500 block">
                Nhóm
              </label>
              <div className="text-[0.775rem] text-slate-690000 font-semibold truncate">{getGroupName()}</div>
            </div>
          </div>
        </div>

        {/* Status & Dates */}
        <div className="flex-1 min-w-0">
          <div className="space-y-1">
            <div>
              <label className="text-[0.775rem] font-medium text-slate-500 mb-1.5 flex items-center gap-1">
                Trạng thái:
                <span className={clsx("text-[0.775rem] text-slate-600", task.statusId ? "text-green-700" : "text-red-700")}>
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

