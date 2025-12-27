"use client"

import { BaseTextInput, BaseTextarea } from "@/components/common/form"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import Modal from "@/components/common/modal/Modal"
import type { CreateLadiPageDto } from "@/features/ladi-page"
import { useEffect, useState } from "react"

interface LadiPageCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (dto: CreateLadiPageDto) => void
  isLoading?: boolean
  initialData?: {
    link: string
    flowId?: string
    name?: string
    description?: string
    isActive: boolean
    approved: boolean
    needApprove: boolean
    approveDate?: string | null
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
  const [flowId, setFlowId] = useState<string | undefined>(undefined)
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
        setFlowId(undefined)
        setName("")
        setDescription("")
        setIsActive(true)
      }
    }
  }, [isOpen, initialData])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!link.trim()) {
      return
    }

    const dto: CreateLadiPageDto = {
      link: link.trim(),
      name: name.trim() || undefined,
      description: description.trim() || undefined,
      isActive,
    }

    if (flowId && flowId.trim()) {
      dto.flowId = flowId.trim()
    }

    onSubmit(dto)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Chỉnh sửa Ladi Page" : "Thêm Ladi Page mới"}
    >
      <form onSubmit={handleSubmit}>
        <div className="h-[40vh] w-[50vw] p-4 space-y-4">
          <BaseTextInput
            label="Link Ladi Page"
            placeholder="https://example.ladipage.vn"
            value={link}
            onChange={(value) => setLink(value)}
            required
            type="url"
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
            <DefaultCheckbox
              checked={isActive}
              onChange={(checked: boolean) => setIsActive(checked)}
            />
            <label className="text-sm text-gray-700">Trạng thái hoạt động</label>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-line">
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
            disabled={isLoading || !link.trim()}
          >
            {isLoading ? "Đang xử lý..." : isEdit ? "Cập nhật" : "Tạo mới"}
          </button>
        </div>
      </form>
    </Modal>
  )
}

