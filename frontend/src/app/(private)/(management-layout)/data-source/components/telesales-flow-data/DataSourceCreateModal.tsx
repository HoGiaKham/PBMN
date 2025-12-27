"use client"

import Modal from "@/components/common/modal/Modal"
import { BaseTextInput, BaseTextarea } from "@/components/common/form"
import Checkbox from "@/components/common/form/Checkbox"
import type { CreateTelesalesFlowDataDto, TelesalesFlowDataType } from "@/features/telesales-flow-data"
import { TelesalesFlowDataType as TypeEnum } from "@/features/telesales-flow-data"
import { useState, useEffect } from "react"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useTelesalesFlowAssignmentsQuery } from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { useMemo } from "react"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"

interface DataSourceCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (dto: CreateTelesalesFlowDataDto) => void
  isLoading?: boolean
  initialData?: {
    flowId?: string
    name?: string
    metadata?: Record<string, any>
    isActive: boolean
    approveStatus?: string
    approveDate?: string | null
    type?: string
  }
  isEdit?: boolean
}

const typeOptions = [
  { id: TypeEnum.HOTLINE, name: "Hotline" },
  { id: TypeEnum.LADI_PAGE, name: "Ladi Page" },
]

export default function DataSourceCreateModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading = false,
  initialData,
  isEdit = false,
}: DataSourceCreateModalProps) {
  const [name, setName] = useState("")
  const [flowId, setFlowId] = useState<string | undefined>(undefined)
  const [link, setLink] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [type, setType] = useState<TelesalesFlowDataType>(TypeEnum.HOTLINE)

  const { data: flows } = useTelesalesFlowAssignmentsQuery()

  const flowOptions = useMemo(() => {
    if (!flows) return []
    return [
      { id: "", name: "-- Chọn Flow --" },
      ...flows,
    ]
  }, [flows])

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setName(initialData.name || "")
        setFlowId(initialData.flowId)
        setIsActive(initialData.isActive)
        const dataType = (initialData.type as TelesalesFlowDataType) || TypeEnum.HOTLINE
        setType(dataType)
        // Nếu là LADI_PAGE, lấy link từ metadata
        if (dataType === TypeEnum.LADI_PAGE && initialData.metadata?.link) {
          setLink(initialData.metadata.link)
        } else {
          setLink("")
        }
      } else {
        setName("")
        setFlowId(undefined)
        setLink("")
        setIsActive(true)
        setType(TypeEnum.HOTLINE)
      }
    }
  }, [isOpen, initialData])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate: Link bắt buộc khi type là LADI_PAGE
    if (type === TypeEnum.LADI_PAGE && !link.trim()) {
      alert("Link là bắt buộc cho Ladi Page")
      return
    }

    let metadata: Record<string, any> | undefined = undefined
    
    // Nếu là LADI_PAGE, lưu link vào metadata
    if (type === TypeEnum.LADI_PAGE) {
      metadata = {
        link: link.trim(),
      }
    }
    // HOTLINE không có metadata

    const dto: CreateTelesalesFlowDataDto = {
      name: name.trim() || undefined,
      metadata,
      type,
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
      title={isEdit ? "Chỉnh sửa nguồn dữ liệu" : "Thêm nguồn dữ liệu mới"}
    >
      <form onSubmit={handleSubmit}>
        <div className="h-[50vh] w-[50vw] p-4 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Loại nguồn dữ liệu
            </label>
            <DefaultSelectDropdown
              value={type}
              options={typeOptions}
              onChange={(option) => setType(option?.id as TelesalesFlowDataType)}
              getLabel={(option) => option.name}
              getValue={(option) => option.id}
              placeholder="-- Chọn loại --"
              className="w-full"
              buttonClassName="w-full"
            />
          </div>

          <BaseTextInput
            label="Tên nguồn dữ liệu (tùy chọn)"
            placeholder="Hotline 1, Nguồn dữ liệu A..."
            value={name}
            onChange={(value) => setName(value)}
          />

          {type === TypeEnum.LADI_PAGE && (
            <BaseTextInput
              label="Link Ladi Page"
              placeholder="https://example.ladipage.vn"
              value={link}
              onChange={(value) => setLink(value)}
              required
              type="url"
            />
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Flow (tùy chọn)
            </label>
            <DefaultSelectDropdown
              value={flowId || ""}
              options={flowOptions}
              onChange={(flow) => setFlowId(flow?.id || undefined)}
              getLabel={(flow) => flow.name}
              getValue={(flow) => flow.id}
              placeholder="-- Chọn Flow --"
              className="w-full"
              buttonClassName="w-full"
              searchable
            />
          </div>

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
            disabled={isLoading || (type === TypeEnum.LADI_PAGE && !link.trim())}
          >
            {isLoading ? "Đang xử lý..." : isEdit ? "Cập nhật" : "Tạo mới"}
          </button>
        </div>
      </form>
    </Modal>
  )
}


