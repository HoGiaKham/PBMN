"use client"

import { type Tag } from "@/features/conversation-tags"
import clsx from "clsx"

interface Props {
  tags: Tag[]
  selectedTagIds: string[]
  onToggleTag: (tagId: string) => void
  onSelectAll: () => void
  loading?: boolean
}

export default function TagsSyncList({
  tags,
  selectedTagIds,
  onToggleTag,
  onSelectAll,
  loading = false,
}: Props) {
  const allSelected =
    tags.length > 0 && tags.every((tag) => selectedTagIds.includes(String(tag.id)))

  if (loading) {
    return (
      <div className="border border-line rounded-lg overflow-hidden">
        <div className="p-8 text-center text-slate-500">Đang tải...</div>
      </div>
    )
  }

  if (tags.length === 0) {
    return (
      <div className="border border-line rounded-lg overflow-hidden">
        <div className="p-8 text-center text-slate-500">Không có thẻ nào</div>
      </div>
    )
  }

  return (
    <div className="border border-line rounded-lg overflow-hidden">
      {/* Table Header */}
      <div className="bg-slate-50 border-b border-line">
        <div className="grid grid-cols-[60px_80px_1fr_200px] gap-4 px-4 py-3">
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onSelectAll}
              className="w-4 h-4 accent-primary cursor-pointer"
            />
          </div>
          <div className="text-[0.8rem] font-semibold text-slate-700">STT</div>
          <div className="text-[0.8rem] font-semibold text-slate-700">Tên thẻ</div>
          <div className="text-[0.8rem] font-semibold text-slate-700">Màu sắc</div>
        </div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-line max-h-[400px] overflow-y-auto">
        {tags.map((tag, index) => (
          <label
            key={tag.id}
            className={clsx(
              "grid grid-cols-[60px_80px_1fr_200px] gap-4 px-4 py-3 cursor-pointer transition-colors hover:bg-slate-50",
              selectedTagIds.includes(String(tag.id)) && "bg-primary-bg/30",
            )}
          >
            <div className="flex items-center justify-center">
              <input
                type="checkbox"
                checked={selectedTagIds.includes(String(tag.id))}
                onChange={() => onToggleTag(String(tag.id))}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
            </div>
            <div className="flex items-center text-[0.825rem] text-slate-600 font-medium">
              {index + 1}
            </div>
            <div className="flex items-center">
              <span className="text-[0.825rem] tracking-tight line-clamp-1 text-slate-800 font-medium">
                {tag.name}
              </span>
            </div>
            <div className="flex items-center">
              <div
                className="px-4 h-[20px] rounded-full inline-flex items-center justify-center min-w-[120px]"
                style={{ backgroundColor: tag.color }}
              ></div>
            </div>
          </label>
        ))}
      </div>

      {/* Footer with count */}
      <div className="bg-slate-50 border-t border-line px-4 py-2">
        <p className="text-[0.8rem] text-slate-600">
          Đã chọn <span className="font-semibold text-primary">{selectedTagIds.length}</span> /{" "}
          {tags.length} thẻ
        </p>
      </div>
    </div>
  )
}
