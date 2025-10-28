"use client"

import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
 import { showToast } from "@/components/common/ToastMessage"
import {
  createTopic,
  QuickReplyTemplateTopic,
  updateTopic,
} from "@/features/conversation-quick-reply-template"
import clsx from "clsx"
import React, { useCallback, useEffect, useState } from "react"

interface QuickReplyTopicModalFormProps {
  topic?: QuickReplyTemplateTopic
  channelId: number
  onClose: () => void
  onSuccess: () => void
}

const TOPIC_COLORS = [
  { name: "Blue", hex: "#1E40AF" },
  { name: "Red", hex: "#B91C1C" },
  { name: "Green", hex: "#15803D" },
  { name: "Yellow", hex: "#A16207" },
  { name: "Purple", hex: "#6D28D9" },
  { name: "Pink", hex: "#BE185D" },
  { name: "Indigo", hex: "#4338CA" },
  { name: "Orange", hex: "#C2410C" },
  { name: "Teal", hex: "#0F766E" },
  { name: "Cyan", hex: "#0E7490" },
]

export default function QuickReplyTopicModalForm({
  topic,
  channelId,
  onClose,
  onSuccess,
}: QuickReplyTopicModalFormProps) {
  const [name, setName] = useState("")
  const [color, setColor] = useState(TOPIC_COLORS[0].hex)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (topic) {
      setName(topic.name)
      setColor(topic.color)
    }
  }, [topic])

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()

      if (!name.trim()) {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Tên topic không được để trống",
        })
        return
      }

      setLoading(true)

      try {
        if (topic) {
          await updateTopic(topic.id, { name: name.trim(), color })
          showToast({
            status: "success",
            title: "Cập nhật topic",
            content: `Topic "${name}" đã được cập nhật thành công.`,
          })
        } else {
          await createTopic({ name: name.trim(), color, channelId })
          showToast({
            status: "success",
            title: "Tạo topic",
            content: `Topic "${name}" đã được tạo thành công.`,
          })
        }
        onSuccess()
      } catch (error: any) {
        console.error("Error saving topic:", error)
        showToast({
          status: "failed",
          title: "Lỗi",
          content: error.message || "Có lỗi xảy ra khi lưu topic.",
        })
      } finally {
        setLoading(false)
      }
    },
    [name, color, topic, channelId, onSuccess],
  )

  return (
    <form onSubmit={handleSubmit}>
      <div className="p-4 space-y-4 w-[400px]">
        {/* Name Input */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Tên chủ đề<span className="text-red-500">*</span>
          </label>
          <BaseTextInput
            type="text"
            value={name}
            onChange={(value) => setName(value)}
            placeholder="Nhập tên chủ đề..."
            autoFocus
          />
        </div>

        {/* Color Picker */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Màu sắc
          </label>
          <div className="grid grid-cols-5 gap-3">
            {TOPIC_COLORS.map((colorOption) => (
              <button
                key={colorOption.hex}
                type="button"
                onClick={() => setColor(colorOption.hex)}
                className={clsx(
                  "w-12 h-12 rounded-full transition-all hover:scale-110",
                  color === colorOption.hex && "ring-4 ring-offset-2 ring-primary",
                )}
                style={{ backgroundColor: colorOption.hex }}
                title={colorOption.name}
              />
            ))}
          </div>
        </div>

        {/* Preview */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Xem trước
          </label>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 border border-line">
            <div
              className="w-8 h-8 rounded-full flex-shrink-0"
              style={{ backgroundColor: color }}
            />
            <span className="text-sm font-medium text-slate-800">
              {name.trim() || "Tên chủ đề"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-3 p-3 border-t border-line">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Hủy
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={loading}>
          {topic ? "Cập nhật" : "Tạo mới"}
        </Button>
      </div>
    </form>
  )
}

