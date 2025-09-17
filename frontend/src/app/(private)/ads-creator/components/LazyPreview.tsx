"use client"

import Image from "next/image"
import { memo, useEffect, useRef, useState } from "react"
import { AdBatchItemMedia } from "@/features/marketing/ads-creator/dto"

interface BasePreviewProps {
  file?: AdBatchItemMedia
  visible: boolean
  onChange: (file: File) => void
}

/**
 * ImagePreview
 */
const ImagePreview = memo(function ImagePreview({
  file,
  visible,
  onChange,
}: BasePreviewProps) {
  if (!visible) {
    return (
      <div className="flex items-center justify-center text-xs text-gray-400 w-full h-full">
        Loading image...
      </div>
    )
  }

  if (file?.url && file?.mimeType?.startsWith("image/")) {
    return (
      <div className="relative w-full h-full">
        <Image
          src={file.url}
          alt={file.originalName ?? "preview image"}
          fill
          sizes="200px"
          className="object-cover rounded-df"
        />
        <label className="absolute top-2 left-2 bg-white text-black font-semibold px-2 py-1 rounded text-xs cursor-pointer">
          Chọn lại
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) {
                onChange(e.target.files[0])
              }
            }}
          />
        </label>
      </div>
    )
  }

  return (
    <label className="flex items-center justify-center w-full h-full cursor-pointer text-primary font-semibold text-[0.85rem] leading-none">
      Chọn hình ảnh
      <input
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          if (e.target.files?.[0]) {
            onChange(e.target.files[0])
          }
        }}
      />
    </label>
  )
})

/**
 * VideoPreview
 */
const VideoPreview = memo(function VideoPreview({
  file,
  visible,
  onChange,
}: BasePreviewProps) {
  if (!visible) {
    return (
      <div className="flex items-center justify-center text-xs text-gray-400 w-full h-full">
        Loading video...
      </div>
    )
  }

  if (file?.url && file?.mimeType?.startsWith("video/")) {
    return (
      <div className="relative w-full h-full">
        <video
          src={file.url}
          preload="metadata"
          controls
          className="w-full h-full rounded-df object-cover"
          onClick={(e) => {
            ;(e.currentTarget as HTMLVideoElement).controls = true
          }}
        />
        <label className="absolute top-2 left-2 bg-white text-black font-semibold px-2.5 py-1 rounded text-xs cursor-pointer">
          Chọn lại
          <input
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) {
                onChange(e.target.files[0])
              }
            }}
          />
        </label>
      </div>
    )
  }

  return (
    <label className="flex items-center justify-center w-full h-full cursor-pointer text-primary font-semibold text-[0.85rem] leading-none">
      Chọn video
      <input
        type="file"
        accept="video/*"
        hidden
        onChange={(e) => {
          if (e.target.files?.[0]) {
            onChange(e.target.files[0])
          }
        }}
      />
    </label>
  )
})

/**
 * LazyPreview: chứa 2 block song song
 */
interface Props {
  image?: AdBatchItemMedia
  video?: AdBatchItemMedia
  onChange: (kind: "image" | "video", file: File) => void
}

export default function LazyPreview({ image, video, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.1 },
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      className="grid grid-cols-2 gap-2.5 h-50"
    >
      <div className="bg-gray-100 flex items-center justify-center overflow-hidden relative rounded-df">
        <VideoPreview
          file={video}
          visible={visible}
          onChange={(file) => onChange("video", file)}
        />
      </div>
      <div className="bg-gray-100 flex items-center justify-center overflow-hidden relative rounded-df">
        <ImagePreview
          file={image}
          visible={visible}
          onChange={(file) => onChange("image", file)}
        />
      </div>
    </div>
  )
}
