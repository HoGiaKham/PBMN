"use client"

import Image from "next/image"
import React from "react"
import { FacebookAttachmentRaw } from "@/features/facebook/types"
import { getAttachmentKind, getAttachmentUrls } from "@/lib/server/attachmentHelpers"

interface MessageAttachmentsProps {
  attachments: FacebookAttachmentRaw[]
}

export default function MessageAttachments({ attachments }: MessageAttachmentsProps) {
  if (!attachments || attachments.length === 0) return null

  return (
    <div className="mt-2 space-y-2">
      {attachments.map((att) => {
        const kind = getAttachmentKind(att)
        const { url, previewUrl } = getAttachmentUrls(att)

        switch (kind) {
          case "image":
            return (
              <div
                key={att.id + att.name + att.name}
                className="relative w-48 h-48 rounded-md overflow-hidden border border-line"
              >
                <Image
                  src={previewUrl || url}
                  alt={att.name || "Image attachment"}
                  fill
                  className="object-cover"
                // Nếu domain ảnh chưa whitelist trong next.config.js:
                // unoptimized
                // priority={false}
                />
              </div>
            )

          case "video":
            return (
              <div
                key={att.id + att.name}
                className="w-64 max-w-full rounded-md overflow-hidden border border-line"
              >
                <video
                  src={url}
                  controls
                  controlsList="nodownload noplaybackrate noremoteplayback nofullscreen noPictureInPicture"
                  disablePictureInPicture={true}
                  className="w-full h-auto max-h-[400px] object-contain bg-black"
                />
              </div>
            )

          case "sticker":
            return (
              <div key={att.id + att.name} className="w-24 h-24 relative">
                <Image src={url} alt={att.name || "Sticker"} fill className="object-contain" />
              </div>
            )

          case "file":
            return (
              <div key={att.id + att.name} className="text-sm">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline break-all"
                >
                  {/* Hiển thị tên hoặc mime */}
                  📎 {att.name || att.mime_type || "Tệp đính kèm"}
                </a>
              </div>
            )

          default:
            return (
              <div key={att.id + att.name} className="text-gray-500 text-xs">
                [Không hỗ trợ hiển thị loại file này]
              </div>
            )
        }
      })}
    </div>
  )
}
