"use client"

import { formatMessageTime } from "@/lib/server/formatDate"
import type { IntegrationConfig } from "@/features/integration-config/services/integration-config.service"

interface ConfigListProps {
  configs: IntegrationConfig[]
  isLoading: boolean
  onEdit: (config: IntegrationConfig) => void
  onDelete: (id: string) => void
  onToggleActive: (config: IntegrationConfig) => void
}

export default function ConfigList({
  configs,
  isLoading,
  onEdit,
  onDelete,
  onToggleActive,
}: ConfigListProps) {
  if (isLoading) {
    return <p className="text-sm text-gray-400">Đang tải...</p>
  }

  if (configs.length === 0) {
    return <p className="text-sm text-gray-400">Chưa có kết nối nào cho ứng dụng này.</p>
  }

  return (
    <ul className="space-y-3">
      {configs.map((config) => (
        <li
          key={config.id}
          className="rounded-df border border-line bg-slate-50 px-4 py-3 text-sm text-gray-600"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <p className="font-medium text-gray-800">{config.name}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    config.isActive
                      ? "bg-emerald-100 text-emerald-600"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {config.isActive ? "Đang hoạt động" : "Tạm dừng"}
                </span>
              </div>
              {config.config.token && (
                <p className="text-xs text-gray-400">
                  Token • ⋯{String(config.config.token).slice(-4)}
                </p>
              )}
              <p className="text-xs text-gray-400">
                Cập nhật {formatMessageTime(config.updatedAt)}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => onToggleActive(config)}
                className="rounded px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
              >
                {config.isActive ? "Tạm dừng" : "Kích hoạt"}
              </button>
              <button
                type="button"
                onClick={() => onEdit(config)}
                className="rounded px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100"
              >
                Sửa
              </button>
              <button
                type="button"
                onClick={() => onDelete(config.id)}
                className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Xóa
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

