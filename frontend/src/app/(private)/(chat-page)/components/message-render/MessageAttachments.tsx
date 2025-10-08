"use client"

import VoicePlayer from "@/components/common/VoicePlayer"
import { NormalizedAttachmentContainer, NormalizedAttachment } from "@/features/facebook/types"
import clsx from "clsx"
import Image from "next/image"

interface MessageAttachmentsProps {
  direction: "inbound" | "outbound",
  attachments?: NormalizedAttachmentContainer
}

export default function MessageAttachments({ attachments, direction }: MessageAttachmentsProps) {
  if (!attachments || !attachments.data || attachments.data.length === 0) return null

  return (
    <div className="mt-2 space-y-2">
      {attachments.data.map((att: NormalizedAttachment) => {
        const url = att.url || ""
        const previewUrl = att.previewUrl || ""

        switch (att.type) {
          case "image":
            return (
              <div
                key={att.id}
                className="relative w-48 h-48 rounded-md overflow-hidden border border-line"
              >
                <Image
                  src={previewUrl || url}
                  alt={att.name || "Image attachment"}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            )

          case "video":
            return (
              <div
                key={att.id}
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
              <div key={att.id} className="w-14 h-14 relative">
                <Image
                  src={url}
                  alt={att.name || "Sticker"}
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            )

          case "audio":
            const isOutbound = direction === "outbound"

            return (
              <div key={att.id}>
                <VoicePlayer
                  url={`/api/proxy?url=${encodeURIComponent(url)}`}
                  className={clsx(
                    "px-3 py-2 rounded-full w-[300px]",
                    isOutbound
                      ? "bg-blue-600 text-white ml-auto justify-end"
                      : "bg-gray-200 text-gray-900 mr-auto justify-start"
                  )}
                  playButtonClassName={clsx(
                    isOutbound
                      ? "bg-blue-500 text-white"
                      : "bg-gray-300 text-gray-800"
                  )}
                  waveformClassName={clsx(
                    "h-[30px]",
                    isOutbound
                      ? "[&>wave]:text-blue-500"
                      : "[&>wave]:text-gray-400"
                  )}
                  timeClassName={clsx(
                    "text-sm",
                    isOutbound ? "text-white" : "text-gray-600"
                  )}
                />
              </div>
            )

          case "file":
            return (
              <div key={att.id} className="text-sm">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline break-all"
                >
                  📎 {att.name || att.mimeType || "Tệp đính kèm"}
                </a>
              </div>
            )

          default:
            return (
              <div key={att.id} className="text-gray-500 text-xs">
                [Không hỗ trợ hiển thị loại file này]
              </div>
            )
        }
      })}
    </div>
  )
}
