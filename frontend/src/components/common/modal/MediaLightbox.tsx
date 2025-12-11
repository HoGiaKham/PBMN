"use client"

import { useEffect, useId } from "react"
import { useOverlayStack } from "@/hooks/useOverlayStack"
import Lightbox from "yet-another-react-lightbox"
import type { Slide } from "yet-another-react-lightbox"
import "yet-another-react-lightbox/styles.css"
import Video from "yet-another-react-lightbox/plugins/video"

export interface LightboxFile {
  url: string
  type: "image" | "video"
  mimeType?: string
  alt?: string
}

interface MediaLightboxProps {
  file: LightboxFile | null
  onClose: () => void
}

export default function MediaLightbox({ file, onClose }: MediaLightboxProps) {
  const id = useId()
  const { register, unregister } = useOverlayStack()

  useEffect(() => {
    if (file) register(id)
    return () => unregister(id)
  }, [file, id, register, unregister])

  if (!file) return null

  const isFacebookVideo =
    file.type === "video" && (file.url.includes("facebook.com") || file.url.includes("fbcdn.net"))

  let slides: Slide[] = []

  if (file.type === "image") {
    slides = [
      {
        src: file.url,
        alt: file.alt,
        type: "image",
      },
    ]
  } else if (file.type === "video") {
    slides = [
      {
        type: "video",
        sources: [{ src: file.url, type: file.mimeType || "video/mp4" }],
        width: 1280,
        height: 720,
        autoPlay: true,
        muted: true,
      },
    ]
  }

  console.log(slides)

  return (
    <Lightbox
      key={file.url} // ép remount khi đổi video
      open={!!file}
      close={onClose}
      slides={slides}
      plugins={!isFacebookVideo && file.type === "video" ? [Video] : []}
      controller={{ closeOnBackdropClick: true }}
      render={{
        buttonPrev: () => null,
        buttonNext: () => null,
      }}
    />
  )
}
