"use client"

import Button from "@/components/common/button/Button"
import { BaseTextarea } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import PageAttachmentModal from "@/components/common/upload-file-modal/PageAttachmentModal"
import { UnifiedMediaFile } from "@/components/common/upload-file-modal/UploadFileModal"
import {
  createQuickReplyTemplate,
  CreateQuickReplyTemplateDto,
  MessageAttachmentDto,
  QuickReplyTemplate,
  QuickReplyTemplateTopic,
  TemplateMessage,
  updateQuickReplyTemplate,
  UpdateQuickReplyTemplateDto,
} from "@/features/conversation-quick-reply-template"
import { getChannelById } from "@/features/channel/services/channel-service"
import { useQuery } from "@tanstack/react-query"
import React, { useCallback, useEffect, useState } from "react"
import {
  LuGripVertical as GripVertical,
  LuImage as ImageIcon,
  LuPlus as Plus,
  LuTrash2 as Trash2,
  LuUpload as Upload,
  LuX as X,
} from "react-icons/lu"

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
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false)
  const [currentMessageIndex, setCurrentMessageIndex] = useState<number | null>(null)

  // Query channel data để lấy pageId và accessToken
  const { data: channel } = useQuery({
    queryKey: ["channel", channelId],
    queryFn: () => getChannelById(channelId),
    enabled: !!channelId,
  })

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

  const openUploadModal = useCallback((messageIndex: number) => {
    setCurrentMessageIndex(messageIndex)
    setIsUploadModalOpen(true)
  }, [])

  const handleFilesSelected = useCallback(
    (selectedFiles: UnifiedMediaFile[]) => {
      if (currentMessageIndex === null) return

      // Convert UnifiedMediaFile to MessageAttachmentDto
      const newAttachments: MessageAttachmentDto[] = selectedFiles.map((file) => {
        // Determine type from sourceType or mimeType
        let type: "image" | "video" | "audio" | "file" = "file"

        if (file.sourceType === "facebook-image") {
          type = "image"
        } else if (file.sourceType === "facebook-video") {
          type = "video"
        } else if (file.mimeType) {
          if (file.mimeType.startsWith("image/")) type = "image"
          else if (file.mimeType.startsWith("video/")) type = "video"
          else if (file.mimeType.startsWith("audio/")) type = "audio"
        }

        return {
          id: String(file.id), // Convert to string if needed
          type,
          url: file.url,
          previewImage: file.previewImage,
          name: file.name,
          mimeType: file.mimeType,
          size: Number(file.size),
        }
      })

      // Add to message
      setMessages((prev) =>
        prev.map((msg, i) => {
          if (i === currentMessageIndex) {
            const currentAttachments = msg.attachments || []
            return {
              ...msg,
              attachments: [...currentAttachments, ...newAttachments],
            }
          }
          return msg
        }),
      )

      showToast({
        status: "success",
        title: "Đã thêm attachments",
        content: `Đã thêm ${selectedFiles.length} file vào tin nhắn`,
      })

      setIsUploadModalOpen(false)
      setCurrentMessageIndex(null)
    },
    [currentMessageIndex],
  )

  const removeAttachment = useCallback((messageIndex: number, attachmentIndex: number) => {
    setMessages((prev) =>
      prev.map((msg, i) => {
        if (i === messageIndex && msg.attachments) {
          return {
            ...msg,
            attachments: msg.attachments.filter((_, j) => j !== attachmentIndex),
          }
        }
        return msg
      }),
    )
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
          <DefaultSelectDropdown
            options={topicOptions}
            value={formData.topicId as string | undefined}
            onChange={(value) =>
              setFormData((prev) => ({ ...prev, topicId: value.value || undefined }))
            }
            placeholder="Chọn topic..."
            getLabel={(option) => option.label}
            getValue={(option) => option.value}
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

                  {/* Attachments Section */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-slate-700">Attachments</label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openUploadModal(index)}
                      >
                        <Upload size={14} />
                        Thêm file
                      </Button>
                    </div>

                    {/* Attachments List */}
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="space-y-2">
                        {message.attachments.map((att: MessageAttachmentDto, attIdx: number) => (
                          <div
                            key={attIdx}
                            className="flex items-center justify-between p-2 bg-white border border-line rounded hover:border-blue-200 transition"
                          >
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {/* Thumbnail for images */}
                              {att.type === "image" && att.previewImage && (
                                <div className="w-10 h-10 rounded overflow-hidden bg-slate-100 flex-shrink-0">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={att.previewImage}
                                    alt={att.name || "Attachment"}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}

                              {/* Type badge */}
                              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded font-medium uppercase">
                                {att.type}
                              </span>

                              {/* File info */}
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-slate-700 truncate font-medium">
                                  {att.name || "Untitled"}
                                </div>
                                {att.size && (
                                  <div className="text-xs text-slate-400">
                                    {Math.round(att.size / 1024)}KB
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={() => removeAttachment(index, attIdx)}
                              className="p-1.5 hover:bg-red-50 rounded transition group"
                              title="Xóa attachment"
                            >
                              <X size={14} className="text-slate-400 group-hover:text-red-500" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Empty state */}
                    {(!message.attachments || message.attachments.length === 0) && (
                      <div className="text-center py-4 border border-dashed border-line rounded bg-slate-50">
                        <ImageIcon size={24} className="mx-auto text-slate-300 mb-1" />
                        <p className="text-xs text-slate-400">Chưa có attachment nào</p>
                      </div>
                    )}
                  </div>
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

      {/* Page Attachment Modal */}
      <PageAttachmentModal
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false)
          setCurrentMessageIndex(null)
        }}
        onChange={handleFilesSelected}
        multiple={true}
        pageId={channel?.providerId}
        accessToken={channel?.accountChannels?.[0]?.accessToken}
      />
    </form>
  )
}
