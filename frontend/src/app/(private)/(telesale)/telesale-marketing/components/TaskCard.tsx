"use client"

import React from "react"
import type { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import { TelesalesTaskSourceType } from "@/lib/shared/enums/telesales.enums"
import StatusBadge from "@/components/common/StatusBadge"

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
    // Marketing page không có userSettings, chỉ hiển thị groupUserId nếu có
    return task.groupUserId || "-"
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
    <div className="bg-white border border-line rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="grid grid-cols-12 gap-4">
        {/* Customer Info - Col 1-3 */}
        <div className="col-span-12 md:col-span-3">
          <div className="space-y-2">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Khách hàng
              </label>
              <div className="text-sm font-semibold text-slate-900">
                {task.customerName || "-"}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Số điện thoại
              </label>
              <div className="text-sm text-blue-700 font-medium">
                {task.phone || "-"}
              </div>
            </div>
          </div>
        </div>

        {/* Source & Flow - Col 4-6 */}
        <div className="col-span-12 md:col-span-3">
          <div className="space-y-2">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Nguồn dữ liệu
              </label>
              <div className="text-sm text-slate-900">
                <div className="font-medium">{getSourceTypeLabel(task.sourceType)}</div>
                {providerName !== "-" && (
                  <div className="text-xs text-slate-500 mt-0.5">{providerName}</div>
                )}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Flow
              </label>
              <div className="text-sm text-slate-900">{getFlowName()}</div>
            </div>
          </div>
        </div>

        {/* Assignee & Group - Col 7-9 */}
        <div className="col-span-12 md:col-span-3">
          <div className="space-y-2">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Người xử lý
              </label>
              <div className="text-sm text-slate-900 font-medium">
                {getAssigneeName()}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Nhóm
              </label>
              <div className="text-sm text-slate-900">{getGroupName()}</div>
            </div>
          </div>
        </div>

        {/* Status & Dates - Col 10-12 */}
        <div className="col-span-12 md:col-span-3">
          <div className="space-y-2">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Trạng thái
              </label>
              <StatusBadge
                variant={task.statusId ? "active" : "inactive"}
                label={getStatusLabel()}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Ngày tạo
              </label>
              <div className="text-xs text-slate-600">
                {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">
                Ngày cập nhật
              </label>
              <div className="text-xs text-slate-600">
                {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

