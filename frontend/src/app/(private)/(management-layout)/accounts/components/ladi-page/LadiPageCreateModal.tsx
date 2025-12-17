"use client"

import Modal from "@/components/common/modal/Modal"
import { BaseTextInput, BaseTextarea } from "@/components/common/form"
import Checkbox from "@/components/common/form/Checkbox"
import type { CreateLadiPageDto } from "@/features/ladi-page"
import { useState, useEffect } from "react"

interface LadiPageCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (dto: CreateLadiPageDto) => void
  isLoading?: boolean
  initialData?: {
    link: string
    flowId: string
    name?: string
    description?: string
    isActive: boolean
  }
  isEdit?: boolean
}

export default function LadiPageCreateModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  initialData,
  isEdit = false,
}: LadiPageCreateModalProps) {
  const [link, setLink] = useState("")
  const [flowId, setFlowId] = useState("")
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setLink(initialData.link)
        setFlowId(initialData.flowId)
        setName(initialData.name || "")
        setDescription(initialData.description || "")
        setIsActive(initialData.isActive)
      } else {
        setLink("")
        setFlowId("")
        setName("")
        setDescription("")
        setIsActive(true)
      }
    }
  }, [isOpen, initialData])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!link.trim() || !flowId.trim()) {
      return
    }

    onSubmit({
      link: link.trim(),
      flowId: flowId.trim(),
      name: name.trim() || undefined,
      description: description.trim() || undefined,
      isActive,
    })
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Chỉnh sửa Ladi Page" : "Thêm Ladi Page mới"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <BaseTextInput
          label="Link Ladi Page"
          placeholder="https://example.ladipage.vn"
          value={link}
          onChange={(value) => setLink(value)}
          required
          type="url"
        />

        <BaseTextInput
          label="Flow ID"
          placeholder="Nhập Flow ID"
          value={flowId}
          onChange={(value) => setFlowId(value)}
          required
          disabled={isEdit}
        />

        <BaseTextInput
          label="Tên trang (tùy chọn)"
          placeholder="Trang chủ, Landing page..."
          value={name}
          onChange={(value) => setName(value)}
        />

        <BaseTextarea
          label="Mô tả (tùy chọn)"
          placeholder="Mô tả về trang này..."
          value={description}
          onChange={(value) => setDescription(value)}
          rows={3}
        />

        <div className="flex items-center gap-2">
          <Checkbox
            checked={isActive}
            onChange={(checked: boolean) => setIsActive(checked)}
          />
          <label className="text-sm text-gray-700">Trạng thái hoạt động</label>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition"
            disabled={isLoading}
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition"
            disabled={isLoading || !link.trim() || !flowId.trim()}
          >
            {isLoading ? "Đang xử lý..." : isEdit ? "Cập nhật" : "Tạo mới"}
          </button>
        </div>
      </form>
    </Modal>
  )
}

