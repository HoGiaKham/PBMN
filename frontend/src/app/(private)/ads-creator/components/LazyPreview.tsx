"use client"

import Image from "next/image"
import { memo, useEffect, useRef, useState } from "react"
import type { AdBatchItemImage, AdBatchItemMedia } from "@/features/marketing/ads-creator/dto"

interface BasePreviewProps {
  file?: AdBatchItemImage
  visible: boolean
  onPick: () => void
}

/**
 * ImagePreview
 */
const ImagePreview = memo(function ImagePreview({ file, visible, onPick }: BasePreviewProps) {
  if (!visible) {
    return (
      <div className="flex items-center justify-center text-xs text-gray-400 w-full h-full">
        Loading image...
      </div>
    )
  }

  if (file?.url) {
    return (
      <div className="relative w-full h-full">
        <Image
          src={file.url}
          alt={"preview image"}
          fill
          sizes="200px"
          className="object-cover rounded-df"
        />
        <button
          type="button"
          onClick={onPick}
          className="absolute top-2 left-2 bg-white text-black font-semibold px-2 py-1 rounded text-xs cursor-pointer"
        >
          Chọn lại
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onPick}
      className="flex items-center justify-center w-full h-full cursor-pointer text-primary font-semibold text-[0.85rem] leading-none"
    >
      Chọn hình ảnh
    </button>
  )
})

/**
 * VideoPreview
 */
const VideoPreview = memo(function VideoPreview({ file, visible, onPick }: BasePreviewProps) {
  if (!visible) {
    return (
      <div className="flex items-center justify-center text-xs text-gray-400 w-full h-full">
        Loading video...
      </div>
    )
  }

  if (file?.url) {
    return (
      <div className="relative w-full h-full">
        <video
          src={file.url}
          preload="metadata"
          controls
          className="w-full h-full rounded-df object-cover"
        />
        <button
          type="button"
          onClick={onPick}
          className="absolute top-2 left-2 bg-white text-black font-semibold px-2.5 py-1 rounded text-xs cursor-pointer"
        >
          Chọn lại
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={onPick}
      className="flex items-center justify-center w-full h-full cursor-pointer text-primary font-semibold text-[0.85rem] leading-none"
    >
      Chọn video
    </button>
  )
})

/**
 * LazyPreview: chứa 2 block song song
 */
interface Props {
  image?: AdBatchItemImage
  video?: AdBatchItemMedia
  onPick: (kind: "image" | "video") => void
}

export default function LazyPreview({ image, video, onPick }: Props) {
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
    <div ref={ref} className="grid grid-cols-2 gap-2.5 h-50">
      <div className="bg-gray-100 flex items-center justify-center overflow-hidden relative rounded-df">
        <VideoPreview file={video} visible={visible} onPick={() => onPick("video")} />
      </div>
      <div className="bg-gray-100 flex items-center justify-center overflow-hidden relative rounded-df">
        <ImagePreview file={image} visible={visible} onPick={() => onPick("image")} />
      </div>
    </div>
  )
}
