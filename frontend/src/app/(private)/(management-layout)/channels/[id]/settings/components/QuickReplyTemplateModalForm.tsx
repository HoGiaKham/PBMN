"use client"

import Button from "@/components/common/button/Button"
import { BaseTextarea } from "@/components/common/form"
import DefaultDropdown from "@/components/common/dropdown/DefaultDropdown"
import { showToast } from "@/components/common/ToastMessage"
import {
  createQuickReplyTemplate,
  CreateQuickReplyTemplateDto,
  QuickReplyTemplate,
  QuickReplyTemplateTopic,
  TemplateMessage,
  updateQuickReplyTemplate,
  UpdateQuickReplyTemplateDto,
} from "@/features/conversation-quick-reply-template"
import React, { useCallback, useEffect, useState } from "react"
import { LuGripVertical as GripVertical, LuPlus as Plus, LuTrash2 as Trash2 } from "react-icons/lu"

interface QuickReplyTemplateModalFormProps {
  template?: QuickReplyTemplate
  channelId: number
  topics: QuickReplyTemplateTopic[]
  onClose: () => void
  onSuccess: () => void
}

export default function QuickReplyTemplateModalForm({
  template,
  channelId,
  topics,
  onClose,
  onSuccess,
}: QuickReplyTemplateModalFormProps) {
  const [formData, setFormData] = useState({
    topicId: undefined as string | undefined,
    isActive: true,
    order: 0,
  })
  const [messages, setMessages] = useState<TemplateMessage[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (template) {
      setFormData({
        topicId: template.topicId,
        isActive: template.isActive,
        order: template.order,
      })
      setMessages(template.messages || [])
    }
  }, [template])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (messages.length === 0) {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Cần ít nhất 1 message",
        })
        return
      }

      setLoading(true)

      try {
        const dto = {
          ...formData,
          messages: messages.map((msg, index) => ({
            ...msg,
            order: index + 1,
          })),
        }

        if (template) {
          await updateQuickReplyTemplate(template.id, dto as UpdateQuickReplyTemplateDto)
          showToast({
            status: "success",
            title: "Cập nhật template",
            content: "Template đã được cập nhật thành công.",
          })
          onSuccess()
        } else {
          await createQuickReplyTemplate({ ...dto, channelId } as CreateQuickReplyTemplateDto)
          showToast({
            status: "success",
            title: "Tạo template",
            content: "Template đã được tạo thành công.",
          })
          onSuccess()
        }
      } catch (error: any) {
        console.error("Error saving template:", error)
        showToast({
          status: "failed",
          title: "Lỗi",
          content: error.message || "Có lỗi xảy ra khi lưu template.",
        })
      } finally {
        setLoading(false)
      }
    },
    [formData, messages, template, channelId, onSuccess],
  )

  const addMessage = useCallback(() => {
    setMessages((prev) => [
      ...prev,
      {
        text: "",
        order: prev.length + 1,
      },
    ])
  }, [])

  const removeMessage = useCallback((index: number) => {
    setMessages((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const updateMessage = useCallback((index: number, field: keyof TemplateMessage, value: any) => {
    setMessages((prev) => prev.map((msg, i) => (i === index ? { ...msg, [field]: value } : msg)))
  }, [])

  const topicOptions = [
    { value: "", label: "Không có topic" },
    ...topics.map((topic) => ({
      value: topic.id,
      label: topic.name,
      color: topic.color,
    })),
  ]

  return (
    <form onSubmit={handleSubmit} className="">
      <div className="p-4 space-y-4 w-[50vw] h-[70vh] overflow-y-auto custom-scrollbar">
        {/* Topic Selector */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Topic</label>
          <DefaultDropdown
            options={topicOptions}
            value={formData.topicId || ""}
            onChange={(value) => setFormData((prev) => ({ ...prev, topicId: value || undefined }))}
            placeholder="Chọn topic..."
            renderOption={(option) => (
              <div className="flex items-center gap-2">
                {option.color && (
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: option.color }}
                  />
                )}
                <span>{option.label}</span>
              </div>
            )}
          />
        </div>

        {/* Messages */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-slate-700">Messages</label>
            <Button type="button" variant="outline" size="sm" onClick={addMessage}>
              <Plus size={16} />
              Thêm message
            </Button>
          </div>

          <div className="space-y-3">
            {messages.map((message, index) => (
              <div key={index} className="border border-line bg-slate-50 rounded-df p-3">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <GripVertical size={16} className="text-slate-500 cursor-move" />
                    <span className="text-[0.85rem] font-semibold text-slate-700">
                      Tin nhắn {index + 1}
                    </span>
                  </div>
                  <Button
                    tabIndex={-1}
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removeMessage(index)}
                  >
                    <Trash2 size={14} />
                    Xóa
                  </Button>
                </div>

                <div className="space-y-3">
                  <BaseTextarea
                    value={message.text || ""}
                    onChange={(e) => updateMessage(index, "text", e)}
                    placeholder="Nhập nội dung tin nhắn..."
                    rows={3}
                    className="bg-white"
                  />
                </div>
              </div>
            ))}

            {messages.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-[0.85rem]">
                <p>Chưa có message nào. Nhấn &ldquo;Thêm message&rdquo; để bắt đầu.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-3 p-3 border-t border-line">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={loading}>
          {template ? "Cập nhật" : "Tạo mới"}
        </Button>
      </div>
    </form>
  )
}
