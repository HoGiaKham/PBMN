"use client"

import IconButton from "@/components/common/button/IconButton"
import { showToast } from "@/components/common/ToastMessage"
import { deleteTopic } from "@/features/conversation-quick-reply-template"
import type { QuickReplyTemplateTopic } from "@/features/conversation-quick-reply-template"
import { LuPencilLine as PencilLine, LuPlus as Plus, LuTrash2 as Trash2 } from "react-icons/lu"

interface Props {
  topics: QuickReplyTemplateTopic[]
  onTopicsChange: () => void
  onCreate: () => void
  onEdit: (topic: QuickReplyTemplateTopic) => void
}

export default function QuickReplyTopicList({ topics, onTopicsChange, onCreate, onEdit }: Props) {
  const handleDeleteTopic = async (topic: QuickReplyTemplateTopic) => {
    if (
      !confirm(
        `Xóa topic "${topic.name}"? Các template thuộc topic này sẽ được chuyển về "Không có topic".`,
      )
    )
      return

    try {
      await deleteTopic(topic.id)
      showToast({
        status: "success",
        title: "Thành công",
        content: `Topic "${topic.name}" đã được xóa`,
      })
      onTopicsChange()
    } catch (error) {
      console.error("Failed to delete topic:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể xóa topic",
      })
    }
  }

  return (
    <div className="p-3 bg-white border border-line rounded-lg">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-slate-700">Quản lý chủ đề</h2>
        <IconButton onClick={onCreate} variant="outline" size="sm">
          <Plus size={14} />
          <span className="text-slate-700 font-semibold">Thêm chủ đề</span>
        </IconButton>
      </div>

      <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
        {topics.length === 0 ? (
          <div className="font-semibold text-center text-sm py-6 text-slate-500">
            Chưa có chủ đề nào
          </div>
        ) : (
          <div className="space-y-2">
            {topics.map((topic) => (
              <div key={topic.id} className="flex items-center gap-3 p-2 rounded-lg bg-slate-50">
                {/* Color */}
                <div
                  className="w-8 h-8 rounded-full border-2 border-white shadow-sm shrink-0"
                  style={{ backgroundColor: topic.color }}
                />

                {/* Name */}
                <div className="flex-1">
                  <span className="text-sm font-medium text-slate-800">{topic.name}</span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onEdit(topic)}
                    className="group p-2 rounded-full hover:bg-primary/10 transition"
                    title="Chỉnh sửa"
                  >
                    <PencilLine
                      size={15}
                      className="text-primary group-hover:scale-110 transition-transform"
                    />
                  </button>
                  <button
                    onClick={() => handleDeleteTopic(topic)}
                    className="group p-2 rounded-full hover:bg-red-100 transition"
                    title="Xóa"
                  >
                    <Trash2
                      size={15}
                      className="text-red-600 group-hover:scale-110 transition-transform"
                    />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
