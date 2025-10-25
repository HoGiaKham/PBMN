"use client"

import Button from "@/components/common/button/Button"
import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import {
  createQuickReplyTemplate,
  CreateQuickReplyTemplateDto,
  QuickReplyTemplate,
  TemplateMessage,
  updateQuickReplyTemplate,
  UpdateQuickReplyTemplateDto,
} from "@/features/conversation-quick-reply-template"
import { LuGripVertical as GripVertical, LuPlus as Plus, LuTrash2 as Trash2 } from "react-icons/lu"
import React, { useCallback, useEffect, useState } from "react"

interface QuickReplyTemplateModalFormProps {
  template?: QuickReplyTemplate
  onClose: () => void
  onSuccess: () => void
}

export default function QuickReplyTemplateModalForm({
  template,
  onClose,
  onSuccess,
}: QuickReplyTemplateModalFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    isActive: true,
    order: 0,
  })
  const [messages, setMessages] = useState<TemplateMessage[]>([])
  const [loading, setLoading] = useState(false)
  const { setMessage } = useMessageToastStore()

  useEffect(() => {
    if (template) {
      setFormData({
        name: template.name,
        description: template.description || "",
        isActive: template.isActive,
        order: template.order,
      })
      setMessages(template.messages || [])
    }
  }, [template])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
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
          setMessage([
            {
              content: `[Cập nhật template] Template "${formData.name}" đã được cập nhật thành công.`,
              type: "success",
            },
          ])
          onSuccess()
        } else {
          await createQuickReplyTemplate(dto as CreateQuickReplyTemplateDto)
          setMessage([
            {
              content: `[Tạo template] Template "${formData.name}" đã được tạo thành công.`,
              type: "success",
            },
          ])
          onSuccess()
        }
      } catch (error) {
        console.error("Error saving template:", error)
        setMessage([
          {
            content: `[Lỗi] Có lỗi xảy ra khi lưu template.`,
            type: "error",
          },
        ])
      } finally {
        setLoading(false)
      }
    },
    [formData, messages, template, onSuccess, setMessage],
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

  const moveMessage = useCallback((fromIndex: number, toIndex: number) => {
    setMessages((prev) => {
      const newMessages = [...prev]
      const [movedMessage] = newMessages.splice(fromIndex, 1)
      newMessages.splice(toIndex, 0, movedMessage)
      return newMessages
    })
  }, [])

  return (
    <form onSubmit={handleSubmit} className="">
      <div className="p-3 space-y-3 w-[50vw] h-[70vh] overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-2 gap-4">
          <BaseTextInput
            label="Tên template"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e }))}
            required
          />
          <BaseTextInput
            label="Thứ tự"
            type="number"
            value={formData.order.toString()}
            onChange={(e) => setFormData((prev) => ({ ...prev, order: parseInt(e) || 0 }))}
          />
        </div>

        <BaseTextarea
          label="Mô tả"
          value={formData.description}
          onChange={(e) => setFormData((prev) => ({ ...prev, description: e }))}
          rows={3}
        />

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="isActive"
            checked={formData.isActive}
            onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
            className="rounded border-gray-300"
          />
          <label htmlFor="isActive" className="text-sm font-medium text-gray-700">
            Kích hoạt template
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-medium text-gray-700">Messages</label>
            <Button type="button" variant="outline" size="sm" onClick={addMessage}>
              <Plus size={16} />
              Thêm message
            </Button>
          </div>

          <div className="space-y-3">
            {messages.map((message, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <GripVertical size={16} className="text-gray-400 cursor-move" />
                    <span className="text-sm font-medium text-gray-600">Message {index + 1}</span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeMessage(index)}
                  >
                    <Trash2 size={14} />
                    Xóa
                  </Button>
                </div>

                <div className="space-y-3">
                  <BaseTextarea
                    label="Nội dung tin nhắn"
                    value={message.text || ""}
                    onChange={(e) => updateMessage(index, "text", e)}
                    placeholder="Nhập nội dung tin nhắn..."
                    rows={2}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <BaseTextInput
                      label="URL Attachment"
                      value={message.attachmentUrl || ""}
                      onChange={(e) => updateMessage(index, "attachmentUrl", e)}
                      placeholder="https://example.com/file.jpg"
                    />
                    <BaseTextInput
                      label="Loại file"
                      value={message.attachmentType || ""}
                      onChange={(e) => updateMessage(index, "attachmentType", e)}
                      placeholder="image, file, video, audio, document"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <BaseTextInput
                      label="Tên file"
                      value={message.attachmentName || ""}
                      onChange={(e) => updateMessage(index, "attachmentName", e)}
                      placeholder="tên-file.jpg"
                    />
                    <BaseTextInput
                      label="MIME Type"
                      value={message.attachmentMimeType || ""}
                      onChange={(e) => updateMessage(index, "attachmentMimeType", e)}
                      placeholder="image/jpeg"
                    />
                  </div>
                </div>
              </div>
            ))}

            {messages.length === 0 && (
              <div className="text-center py-8 text-gray-500">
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
