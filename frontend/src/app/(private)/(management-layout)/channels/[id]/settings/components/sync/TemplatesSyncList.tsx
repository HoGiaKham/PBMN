"use client"

import type { QuickReplyTemplate } from "@/features/conversation-quick-reply-template"
import clsx from "clsx"

interface Props {
  templates: QuickReplyTemplate[]
  selectedTemplateIds: string[]
  onToggleTemplate: (templateId: string) => void
  onSelectAll: () => void
  loading?: boolean
}

export default function TemplatesSyncList({
  templates,
  selectedTemplateIds,
  onToggleTemplate,
  onSelectAll,
  loading = false,
}: Props) {
  const allSelected = templates.length > 0 && selectedTemplateIds.length === templates.length

  if (loading) {
    return (
      <div className="border border-line rounded-lg overflow-hidden">
        <div className="p-8 text-center text-slate-500">Đang tải...</div>
      </div>
    )
  }

  if (templates.length === 0) {
    return (
      <div className="border border-line rounded-lg overflow-hidden">
        <div className="p-8 text-center text-slate-500">Không có mẫu tin nhắn nào</div>
      </div>
    )
  }

  return (
    <div className="border border-line rounded-lg overflow-hidden">
      {/* Table Header */}
      <div className="bg-slate-50 border-b border-line">
        <div className="grid grid-cols-[60px_80px_120px_1fr] gap-4 px-4 py-3">
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={onSelectAll}
              className="w-4 h-4 accent-primary cursor-pointer"
            />
          </div>
          <div className="text-sm font-semibold text-slate-700">STT</div>
          <div className="text-sm font-semibold text-slate-700">Chủ đề</div>
          <div className="text-sm font-semibold text-slate-700">Nội dung tin nhắn</div>
        </div>
      </div>

      {/* Table Body */}
      <div className="divide-y divide-line max-h-[400px] overflow-y-auto">
        {templates.map((template, index) => (
          <label
            key={template.id}
            className={clsx(
              "grid grid-cols-[60px_80px_120px_1fr] gap-4 px-4 py-3 cursor-pointer transition-colors hover:bg-slate-50",
              selectedTemplateIds.includes(template.id) && "bg-primary-bg/30",
            )}
          >
            <div className="flex items-center justify-center">
              <input
                type="checkbox"
                checked={selectedTemplateIds.includes(template.id)}
                onChange={() => onToggleTemplate(template.id)}
                className="w-4 h-4 accent-primary cursor-pointer"
              />
            </div>
            <div className="flex items-center text-sm text-slate-600 font-medium">{index + 1}</div>
            <div className="flex items-center">
              {template.topic ? (
                <div
                  className="px-4 py-0.5 rounded-full inline-flex items-center justify-center w-full"
                  style={{ backgroundColor: template.topic.color }}
                >
                  <span className="text-[0.825rem] font-medium text-white truncate">
                    {template.topic.name}
                  </span>
                </div>
              ) : (
                <span className="text-[0.825rem] font-medium text-slate-400 italic">
                  Không có topic
                </span>
              )}
            </div>
            <div className="flex items-center">
              <p className="text-[0.825rem] tracking-tight text-slate-800 line-clamp-2">
                {template.messages?.map((message) => message.text).join(", ") ||
                  "Không có nội dung"}
              </p>
            </div>
          </label>
        ))}
      </div>

      {/* Footer with count */}
      <div className="bg-slate-50 border-t border-line px-4 py-2">
        <p className="text-[0.8rem] text-slate-600">
          Đã chọn <span className="font-semibold text-primary">{selectedTemplateIds.length}</span> /{" "}
          {templates.length} mẫu tin nhắn
        </p>
      </div>
    </div>
  )
}
