"use client"

import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { FacebookAdImage } from "@/features/facebook/types"
import { FacebookImagesList } from "../../../../app/(private)/ad-channels/components/modals/facebook-quick-create-modal/facebook-quick-sections/facebook-create-content/FacebookImagesList"
import { SelectedImage } from "./type"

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

export default function FacebookWelcomeImages({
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
