"use client"

import { useEffect } from "react"

interface LightboxIframeProps {
  url: string | null
  onClose: () => void
}

export default function MediaLightboxIframe({ url, onClose }: LightboxIframeProps) {
  // đóng khi nhấn phím ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [onClose])

  if (!url) return null

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-80"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full aspect-video bg-black"
        onClick={(e) => e.stopPropagation()} // chặn click bên trong không đóng
      >
        <button onClick={onClose} className="absolute top-2 right-2 text-white text-2xl z-10">
          ✕
        </button>
        <iframe
          key={url} // force reload khi đổi url
          src={url}
          width="100%"
          height="100%"
          style={{ border: "none" }}
          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </div>
  )
}
