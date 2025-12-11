"use client"

import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { LuImage as ImageIcon } from "react-icons/lu"
import Image from "next/image"
import { useState } from "react"
import UploadFileModal from "../../upload-file-modal/UploadFileModal"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

type Props = {
  adChannelId: string
  imageTitle: string
  onChangeImageTitle: (v: string) => void
  imageCaption: string
  onChangeImageCaption: (v: string) => void
}

export default function FacebookWelcomeImages({
  adChannelId,
  imageTitle,
  onChangeImageTitle,
  imageCaption,
  onChangeImageCaption,
}: Props) {
  const [open, setOpen] = useState<boolean>(false)
  const [selectedImage, setSelectedImage] = useState<UnifiedMediaFile | null>(null)

  return (
    <div>
      {/* Fallback container */}
      <div className="flex items-end gap-3">
        <div
          className="w-[120px] h-[62.8px] border border-line rounded flex items-center justify-center overflow-hidden relative cursor-pointer group"
          onClick={() => setOpen(true)}
        >
          {selectedImage?.url ? (
            <Image
              src={selectedImage.url}
              alt={selectedImage.name}
              width={160}
              height={160}
              className="object-cover w-full h-full"
            />
          ) : (
            <span className="text-slate-500 text-xs">Chọn ảnh</span>
          )}
        </div>
        <div className="flex-1">
          <p className="text-xs text-slate-700 mb-2">
            Kích thước hình ảnh được đề xuất: 1200 x 628 pixel
          </p>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setOpen(true)}
            className="outline-none inline-flex items-center gap-2 leading-none rounded border border-line bg-white pl-2 pr-2.5 py-2 text-[13px] hover:bg-gray-50 text-slate-700"
          >
            <ImageIcon size={14} />
            Chọn hình ảnh
          </button>
        </div>
      </div>

      <UploadFileModal
        isOpen={open}
        onChange={(files: UnifiedMediaFile[]) => {
          if (files && files.length > 0) {
            setSelectedImage(files[0])
          }
        }}
        onClose={() => setOpen(false)}
        multiple={false}
        adChannel={adChannelId}
        type="image"
      />

      <div className="space-y-4 mt-4">
        <BaseTextInput
          label="Tiêu đề hình ảnh"
          value={imageTitle}
          onChange={onChangeImageTitle}
          placeholder="Tiêu đề hình ảnh (không bắt buộc)"
        />
        <BaseTextInput
          label="Chú thích hình ảnh"
          value={imageCaption}
          onChange={onChangeImageCaption}
          placeholder="Chú thích hình ảnh (không bắt buộc)"
        />
      </div>
    </div>
  )
}
