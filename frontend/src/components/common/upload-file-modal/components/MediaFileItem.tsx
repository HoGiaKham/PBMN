"use client"

import type { LightboxFile } from "@/components/common/modal/MediaLightbox"
import clsx from "clsx"
import { LuPlay as Play } from "react-icons/lu"
import Image from "next/image"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

type Props = {
  file: UnifiedMediaFile
  lightbox?: LightboxFile | null
  isSelected?: boolean
  onSelect: (file: UnifiedMediaFile) => void
  onPreview?: (file: LightboxFile) => void
}

export default function MediaFileItem({
  file,
  lightbox,
  isSelected = false,
  onSelect,
  onPreview,
}: Props) {
  const isVideo = file.mimeType?.startsWith("video/")
  const isSystem = file.sourceType === "system"
  const isFacebookVideo = file.sourceType === "facebook-video"
  const isFacebookImage = file.sourceType === "facebook-image"

  const handleClick = () => {
    onSelect(file)
    if (lightbox && onPreview) onPreview(lightbox)
  }

  return (
    <div
      className={clsx(
        "flex flex-col border rounded p-1 bg-slate-100 cursor-pointer",
        isSelected ? "border-primary" : "border-transparent",
      )}
      onClick={handleClick}
    >
      {/* Thumbnail */}
      <div className="relative w-full h-[70px] flex items-center justify-center bg-white overflow-hidden rounded">
        {/* Facebook video → luôn dùng previewImage */}
        {isFacebookVideo && file.previewImage ? (
          <Image
            src={file.previewImage}
            alt={file.name}
            fill
            sizes="120px"
            className="object-cover select-none"
          />
        ) : isSystem && isVideo && file.url ? (
          // System video → dùng thẻ <video>
          <video
            className="w-full h-full object-cover"
            muted
            playsInline
            controls={false}
            poster="/placeholder-video.jpg"
          >
            <source src={file.url} type={file.mimeType} />
          </video>
        ) : (isFacebookImage || !isVideo) && file.previewImage ? (
          // Facebook image hoặc file ảnh khác → dùng previewImage
          <Image
            src={file.previewImage}
            alt={file.name}
            fill
            sizes="120px"
            className="object-cover select-none"
          />
        ) : file.url ? (
          // fallback: lấy url để hiển thị ảnh
          <Image
            src={file.url}
            alt={file.name}
            fill
            sizes="120px"
            className="object-cover select-none"
          />
        ) : (
          <span className="text-gray-500 text-xs">Không preview</span>
        )}

        {/* Overlay play icon cho video */}
        {isVideo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/10">
            <Play className="text-white" size={24} />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 text-sm pt-[6px] hover:bg-slate-50">
        <div className="font-medium text-slate-800 truncate text-[0.75rem] select-none">
          {file.name}
        </div>
      </div>
    </div>
  )
}
