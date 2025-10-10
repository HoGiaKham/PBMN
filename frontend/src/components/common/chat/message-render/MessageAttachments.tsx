"use client"

import VoicePlayer from "@/components/common/VoicePlayer"
import { NormalizedAttachmentContainer, NormalizedAttachment } from "@/features/facebook/dto"
import { formatFileSize } from "@/lib/server"
import clsx from "clsx"
import Image from "next/image"
import { FileText, Download } from "lucide-react"
import GenericTemplate from "./GenericTemplate"

interface MessageAttachmentsProps {
  direction: "inbound" | "outbound"
  attachments?: NormalizedAttachmentContainer
}

export default function MessageAttachments({ attachments, direction }: MessageAttachmentsProps) {
  if (!attachments || !attachments.data || attachments.data.length === 0) return null

  // Helper function to generate unique key from multiple fields
  const generateKey = (att: NormalizedAttachment, index: number) => {
    return `${att.type}-${att.id}-${att.name || att.url || index}`
  }

  // Group attachments by type
  const images = attachments.data.filter(att => att.type === "image")
  const others = attachments.data.filter(att => att.type !== "image")

  return (
    <div className="space-y-1">
      {/* Images - hiển thị ngang */}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {images.map((att, index) => {
            const url = att.url || ""
            const previewUrl = att.previewUrl || ""
            const uniqueKey = generateKey(att, index)

            return (
              <div
                key={uniqueKey}
                className={clsx(
                  "relative rounded-md overflow-hidden border border-line",
                  images.length === 1 ? "w-48 h-48" : "w-32 h-32"
                )}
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
          })}
        </div>
      )}

      {/* Other attachments - hiển thị dọc */}
      {others.map((att: NormalizedAttachment, index: number) => {
        const url = att.url || ""
        const uniqueKey = generateKey(att, index)

        switch (att.type) {
          case "image":
            // Already handled above
            return null

          case "video":
            return (
              <div
                key={uniqueKey}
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
              <div key={uniqueKey} className="w-14 h-14 relative my-1">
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
              <div key={uniqueKey}>
                <VoicePlayer
                  url={`/api/proxy?url=${encodeURIComponent(url)}`}
                  className={clsx(
                    "px-3 py-2 rounded-full w-[300px]",
                    isOutbound
                      ? "bg-blue-600 text-white ml-auto justify-end"
                      : "bg-gray-200 text-gray-900 mr-auto justify-start",
                  )}
                  playButtonClassName={clsx(
                    isOutbound ? "bg-blue-500 text-white" : "bg-gray-300 text-gray-800",
                  )}
                  waveformClassName={clsx(
                    "h-[30px]",
                    isOutbound ? "[&>wave]:text-blue-500" : "[&>wave]:text-gray-400",
                  )}
                  timeClassName={clsx("text-sm", isOutbound ? "text-white" : "text-gray-600")}
                />
              </div>
            )

          case "template":
            return (
              <div key={uniqueKey}>
                <GenericTemplate
                  templateData={att.templateData}
                  direction={direction}
                />
              </div>
            )

          case "file":
            return (
              <div key={uniqueKey} className="min-w-[280px] max-w-xs">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={clsx(
                    "flex items-center gap-2.5 px-3 pl-2 py-2 rounded-md border transition-colors",
                    direction === "outbound"
                      ? "border-blue-300 bg-blue-50 hover:border-blue-400"
                      : "border-slate-300 bg-white hover:border-slate-400"
                  )}
                >
                  <div className={clsx(
                    "p-2.5 rounded-sm flex-shrink-0",
                    direction === "outbound" 
                      ? "bg-blue-500"
                      : "bg-slate-500"
                  )}>
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={clsx(
                      "font-semibold text-xs truncate",
                      direction === "outbound" ? "text-blue-800" : "text-slate-800"
                    )}>
                      {att.name || "Tệp đính kèm"}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {att.mimeType && (
                        <span className={clsx(
                          "text-[10px] font-semibold px-1.5 py-0.5 rounded",
                          direction === "outbound" 
                            ? "bg-blue-200 text-blue-800" 
                            : "bg-slate-200 text-slate-600"
                        )}>
                          {att.mimeType.split('/')[1]?.toUpperCase() || att.mimeType}
                        </span>
                      )}
                      {att.size && (
                        <span className="text-[10px] text-slate-500">
                          {formatFileSize(att.size)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Download className={clsx(
                      "w-4 h-4",
                      direction === "outbound" ? "text-blue-800" : "text-slate-600"
                    )} />
                  </div>
                </a>
              </div>
            )

          default:
            return (
              <div 
                key={uniqueKey} 
                className={clsx(
                  "px-4 py-2.5 rounded-md text-xs font-semibold border",
                  direction === "outbound"
                    ? "bg-orange-50 text-orange-700 border-orange-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                )}
              >
                [Không hỗ trợ hiển thị loại file này]
              </div>
            )
        }
      })}
    </div>
  )
}
