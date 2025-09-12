"use client"
import Image from "next/image"
import { useEffect, useRef, useState } from "react"

interface Props {
  type: string
  src: string
  alt?: string
}

export default function LazyPreview({ type, src, alt }: Props) {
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
    <div ref={ref} className="w-full h-40 bg-gray-100 flex items-center justify-center overflow-hidden relative">
      {visible ? (
        type.startsWith("image/") ? (
          <Image src={src} alt={alt ?? ""} fill className="w-full h-full object-cover rounded" />
        ) : type.startsWith("video/") ? (
          <video src={src} controls className="w-full h-full rounded" />
        ) : (
          <p className="text-sm text-gray-500">{alt}</p>
        )
      ) : (
        <span className="text-xs text-gray-400">Loading preview...</span>
      )}
    </div>
  )
}
