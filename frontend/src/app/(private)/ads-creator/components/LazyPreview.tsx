"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"

interface Props {
  name: string
  size: number
  type: string
  src: string
  alt?: string
}

export default function LazyPreview({ name, size, type, src, alt }: Props) {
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

  // format size sang KB/MB
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div ref={ref} className="bg-slate-100 p-2 rounded-md flex gap-3">
      {/* thumbnail */}
      <div className="w-50 h-28 bg-gray-100 flex items-center justify-center overflow-hidden relative rounded-md">
        {visible ? (
          type.startsWith("image/") ? (
            <Image
              src={src}
              alt={alt ?? ""}
              fill
              sizes="200px" // thêm sizes để tránh warning
              className="object-cover rounded-md"
            />
          ) : type.startsWith("video/") ? (
            <video
              src={src}
              controls={false} // tránh bật controls ngay
              preload="metadata" // chỉ tải metadata, không tải full video
              className="w-full h-full rounded-md object-cover"
              onClick={(e) => {
                // click mới bật controls để xem
                ;(e.currentTarget as HTMLVideoElement).controls = true
              }}
            />
          ) : (
            <p className="text-sm text-gray-500">{alt}</p>
          )
        ) : (
          <span className="text-xs text-gray-400">Loading preview...</span>
        )}
      </div>

      {/* info */}
      <div className="flex flex-col">
        <span className="text-[0.9rem] font-medium text-slate-900 line-clamp-1">{name}</span>
        <span className="text-xs text-gray-500 font-semibold">{formatSize(size)}</span>
      </div>
    </div>
  )
}
