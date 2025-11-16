"use client"

import React from "react"
import { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"

interface TelesalesTaskTableProps {
  tasks: TelesalesTask[]
  loading?: boolean
}

export default function TelesalesTaskTable({
  tasks,
  loading = false,
}: TelesalesTaskTableProps) {
  return (
    <div className="w-full bg-white rounded-lg border border-line overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-line">
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[100px]">
                Số điện thoại
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[150px]">
                Tên khách hàng
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[120px]">
                Người đảm nhận
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[120px]">
                Nhân viên Ads
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[100px]">
                Trạng thái
              </th>
              <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700 min-w-[60px]">
                Notes
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[140px]">
                Ngày tạo
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 min-w-[140px]">
                Cập nhật
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">
                  Đang tải...
                </td>
              </tr>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-center text-sm text-gray-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              tasks.map((task) => (
                <tr
                  key={task.id}
                  className="border-b border-line hover:bg-blue-50/30 transition-colors"
                >
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-blue-600 text-sm">{task.phone}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-sm text-gray-700 truncate max-w-[150px]">
                      {task.customerName || "-"}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-sm text-gray-700 truncate max-w-[120px]">
                      {task.user?.fullName || task.user?.username || "-"}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-sm text-gray-700 truncate max-w-[120px]">
                      {task.adsUser?.fullName || task.adsUser?.username || "-"}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    {task.status ? (
                      <span
                        className={clsx(
                          "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                          "bg-blue-100 text-blue-700 border border-blue-200"
                        )}
                      >
                        {task.status.label}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="text-sm font-medium text-gray-700">
                      {task.notes?.length || 0}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs text-gray-600">
                      {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-xs text-gray-600">
                      {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

