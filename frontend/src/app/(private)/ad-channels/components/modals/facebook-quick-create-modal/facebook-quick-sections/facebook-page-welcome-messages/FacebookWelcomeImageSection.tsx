// components/FacebookWelcomeImageSection.tsx
"use client"

import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { FacebookAdImage } from "@/features/facebook/types"
import React from "react"
import { FacebookImagesList } from "../facebook-create-content/FacebookImagesList"

export type SelectedImage = { hash?: string; url?: string; filename?: string } | null

type Props = {
  loading?: boolean
  images?: FacebookAdImage[]
  selectedImage: SelectedImage
  onSelect: (img: SelectedImage) => void
  imageTitle: string
  onChangeImageTitle: (v: string) => void
  imageCaption: string
  onChangeImageCaption: (v: string) => void
  className?: string
  hidePicker?: boolean // nếu muốn ẩn danh sách chọn ảnh (giống đoạn bạn đang hidden)
}

export default function FacebookWelcomeImageSection({
  loading,
  images = [],
  selectedImage,
  onSelect,
  imageTitle,
  onChangeImageTitle,
  imageCaption,
  onChangeImageCaption,
  className,
  hidePicker,
}: Props) {
  return (
    <div className={className}>
      <div className="font-medium mb-2">Hình ảnh</div>

      {!hidePicker && (
        <>
          {loading ? (
            <div className="text-sm text-gray-500">Đang tải hình ảnh từ Facebook…</div>
          ) : (
            <FacebookImagesList
              images={images}
              selectedUrl={selectedImage?.url}
              onSelect={(url?: string, hashOrId?: string, filename?: string) =>
                onSelect(url ? { url, hash: hashOrId, filename } : null)
              }
            />
          )}
        </>
      )}

      <div className="grid grid-cols-2 gap-3 mt-3">
        <BaseTextInput
          value={imageTitle}
          onChange={onChangeImageTitle}
          placeholder="Tiêu đề hình ảnh (không bắt buộc)"
        />
        <BaseTextInput
          value={imageCaption}
          onChange={onChangeImageCaption}
          placeholder="Chú thích hình ảnh (không bắt buộc)"
        />
      </div>
    </div>
  )
}
