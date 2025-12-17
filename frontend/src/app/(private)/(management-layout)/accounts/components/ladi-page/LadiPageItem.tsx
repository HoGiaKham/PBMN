"use client"

import type { LadiPage } from "@/features/ladi-page"
import { LuExternalLink, LuPencil, LuTrash2, LuLink, LuCheck } from "react-icons/lu"
import clsx from "clsx"

interface LadiPageItemProps {
  page: LadiPage
  onEdit: (page: LadiPage) => void
  onDelete: (id: string) => void
  onApprove: (id: string) => void
}

export default function LadiPageItem({ page, onEdit, onDelete, onApprove }: LadiPageItemProps) {
  const handleOpenLink = () => {
    window.open(page.link, "_blank")
  }

  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-md border transition-all h-[156px] group",
        page.isActive
          ? "bg-white border-gray-200 hover:border-primary hover:shadow-md"
          : "bg-gray-50 border-gray-300 opacity-75",
      )}
    >
      <div className="relative z-10 flex flex-col h-full p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <LuLink size={18} className="text-primary flex-shrink-0" />
              <h3 className="text-[0.95rem] font-bold text-gray-900 truncate">
                {page.name || "Ladi Page"}
              </h3>
            </div>
            {page.description && (
              <p className="text-[0.75rem] text-gray-600 line-clamp-2 mb-2">
                {page.description}
              </p>
            )}
          </div>
        </div>

        {/* Link */}
        <div className="flex-1 flex items-center">
          <a
            href={page.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation()
              handleOpenLink()
            }}
            className="text-[0.8rem] text-primary hover:underline truncate flex items-center gap-1"
          >
            <span className="truncate">{page.link}</span>
            <LuExternalLink size={14} />
          </a>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <span
              className={clsx(
                "text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
                page.isActive
                  ? "bg-green-50 text-green-700"
                  : "bg-gray-100 text-gray-600",
              )}
            >
              {page.isActive ? "Hoạt động" : "Tạm dừng"}
            </span>
            <span
              className={clsx(
                "text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
                page.approved
                  ? "bg-blue-50 text-blue-700"
                  : "bg-orange-50 text-orange-700",
              )}
            >
              {page.approved ? "Đã duyệt" : "Chờ duyệt"}
            </span>
            {page.needApprove && (
              <span className="text-[0.7rem] px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-700">
                Cần duyệt
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {page.needApprove && (
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onApprove(page.id)
                }}
                className="p-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition"
                title="Phê duyệt"
              >
                <LuCheck size={16} />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation()
                onEdit(page)
              }}
              className="p-1.5 text-gray-600 hover:text-primary hover:bg-primary-bg rounded transition"
              title="Chỉnh sửa"
            >
              <LuPencil size={16} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                onDelete(page.id)
              }}
              className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded transition"
              title="Xóa"
            >
              <LuTrash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

