"use client"

import { useEffect, useState } from "react"
import { createLadiPage, updateLadiPage } from "@/features/ladi-page"
import type { LadiPage } from "@/features/ladi-page"
import Button from "@/components/common/button/Button"
import { BaseTextInput, BaseTextarea } from "@/components/common/form"
import Checkbox from "@/components/common/form/Checkbox"

type LadiPageModalFormProps = {
  page?: LadiPage
  onClose: () => void
  onSuccess: () => void
}

export default function LadiPageModalForm({
  page,
  onClose,
  onSuccess,
}: LadiPageModalFormProps) {
  const [link, setLink] = useState(page?.link || "")
  const [flowId, setFlowId] = useState(page?.flowId || "")
  const [name, setName] = useState(page?.name || "")
  const [description, setDescription] = useState(page?.description || "")
  const [isActive, setIsActive] = useState(page?.isActive ?? false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (page) {
      setLink(page.link)
      setFlowId(page.flowId)
      setName(page.name || "")
      setDescription(page.description || "")
      setIsActive(page.isActive)
    } else {
      setLink("")
      setFlowId("")
      setName("")
      setDescription("")
      setIsActive(false)
    }
  }, [page])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!link.trim() || !flowId.trim()) {
      alert("Vui lòng nhập đầy đủ Link và Flow ID")
      return
    }

    setIsSubmitting(true)
    try {
      if (page) {
        await updateLadiPage(page.id, {
          link: link.trim(),
          flowId: flowId.trim(),
          name: name.trim() || undefined,
          description: description.trim() || undefined,
          isActive,
        })
      } else {
        await createLadiPage({
          link: link.trim(),
          flowId: flowId.trim(),
          name: name.trim() || undefined,
          description: description.trim() || undefined,
          isActive,
        })
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      console.error("LadiPage save failed:", error)
      alert(error.message || "Có lỗi xảy ra khi lưu Ladi Page")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-w-[700px] bg-white rounded-md w-full">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Link Ladi Page"
              value={link}
              onChange={(v: string) => setLink(v)}
              required
              type="url"
              placeholder="https://example.ladipage.vn"
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Flow ID"
              value={flowId}
              onChange={(v: string) => setFlowId(v)}
              required
              disabled={!!page}
              placeholder="Nhập Flow ID"
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Tên trang (tùy chọn)"
              value={name}
              onChange={(v: string) => setName(v)}
              placeholder="Trang chủ, Landing page..."
            />
          </div>

          <div className="mb-3">
            <BaseTextarea
              label="Mô tả (tùy chọn)"
              value={description}
              onChange={(v: string) => setDescription(v)}
              placeholder="Mô tả về trang này..."
              rows={3}
            />
          </div>

          <div className="mb-5 flex items-center gap-2">
            <Checkbox
              checked={isActive}
              onChange={(checked: boolean) => setIsActive(checked)}
            />
            <label className="text-sm text-gray-700">Trạng thái hoạt động</label>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6" disabled={isSubmitting}>
            {isSubmitting ? "Đang xử lý..." : page ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}

