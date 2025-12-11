"use client"

import VoiceMessage from "@/components/common/chat/chat-section/message-render/VoiceMessage"
import type {
  NormalizedAttachment,
  NormalizedAttachmentContainer,
} from "@/features/conversation/dtos"
import { formatFileSize } from "@/lib/server"
import clsx from "clsx"
import { LuDownload as Download, LuFileText as FileText } from "react-icons/lu"
import Image from "next/image"
import GenericTemplate from "./GenericTemplate"

interface MessageAttachmentsProps {
  direction: "inbound" | "outbound"
  attachments?: NormalizedAttachmentContainer
}

export default function MessageAttachments({ attachments, direction }: MessageAttachmentsProps) {
  if (!attachments || !attachments.data || attachments.data.length === 0) return null

  // Helper function to generate unique key from multiple fields
  const generateKey = (att: NormalizedAttachment, index: number) => {
    return `${att.type}-${att.id}-${att.name}-${index}`
  }

  // Group attachments by type
  const images = attachments.data.filter((att) => att.type === "image")
  const others = attachments.data.filter((att) => att.type !== "image")

  return (
    <div className="space-y-1">
      {/* Images - hiển thị ngang */}
      {images.length > 0 && (
        <div
          className={clsx(
            "flex flex-wrap gap-1",
            direction === "outbound" ? "justify-end" : "justify-start",
          )}
        >
          {images.map((att, index) => {
            const url = att.url || ""
            const previewUrl = att.previewUrl || ""
            const uniqueKey = generateKey(att, index)

            return (
              <div
                key={uniqueKey}
                className={clsx(
                  "relative rounded-md overflow-hidden border border-line",
                  images.length === 1 ? "w-80 h-80" : "w-36 h-36",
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
                className={clsx(
                  "w-70 rounded-md overflow-hidden border border-line",
                  direction === "outbound" ? "ml-auto" : "mr-auto",
                )}
              >
                <video
                  src={url}
                  controls
                  controlsList="nodownload noplaybackrate noremoteplayback nofullscreen noPictureInPicture"
                  disablePictureInPicture={true}
                  className="h-auto max-h-[400px] object-contain bg-black"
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
                <VoiceMessage
                  url={`/api/proxy?url=${encodeURIComponent(url)}`}
                  className={clsx(
                    "px-3 py-2 rounded-full w-[300px]",
                    isOutbound
                      ? "bg-blue-50 border border-blue-200 text-blue-900 ml-auto justify-end"
                      : "bg-slate-50 border border-slate-200 text-slate-900 mr-auto justify-start",
                  )}
                  playButtonClassName={clsx(
                    "transition-colors",
                    isOutbound
                      ? "bg-blue-500 hover:bg-blue-600 text-white"
                      : "bg-slate-500 hover:bg-slate-600 text-white",
                  )}
                  playButtonPlayingClassName={clsx(
                    "transition-colors",
                    isOutbound
                      ? "bg-red-500 hover:bg-red-600 text-white"
                      : "bg-red-500 hover:bg-red-600 text-white",
                  )}
                  waveformClassName="h-[30px]"
                  timeClassName={clsx(
                    "text-sm font-medium",
                    isOutbound ? "text-blue-600" : "text-slate-600",
                  )}
                  waveColor={isOutbound ? "#e0f2fe" : "#f1f5f9"}
                  progressColor={isOutbound ? "#0ea5e9" : "#475569"}
                />
              </div>
            )

          case "template":
            return (
              <div key={uniqueKey}>
                <GenericTemplate templateData={att.templateData} direction={direction} />
              </div>
            )

          case "file":
            return (
              <div key={uniqueKey} className="w-full flex justify-end">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={clsx(
                    "min-w-[280px] flex items-center gap-2.5 px-3 pl-2 py-2 rounded-md border transition-colors",
                    direction === "outbound"
                      ? "border-blue-300 bg-blue-50 hover:border-blue-400"
                      : "border-slate-300 bg-white hover:border-slate-400",
                  )}
                >
                  <div
                    className={clsx(
                      "p-2.5 rounded-sm shrink-0",
                      direction === "outbound" ? "bg-blue-500" : "bg-slate-500",
                    )}
                  >
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className={clsx(
                        "font-semibold text-xs truncate",
                        direction === "outbound" ? "text-blue-800" : "text-slate-800",
                      )}
                    >
                      {att.name || "Tệp đính kèm"}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {att.mimeType && (
                        <span
                          className={clsx(
                            "text-[10px] font-semibold px-1.5 py-0.5 rounded",
                            direction === "outbound"
                              ? "bg-blue-200 text-blue-800"
                              : "bg-slate-200 text-slate-600",
                          )}
                        >
                          {att.mimeType.split("/")[1]?.toUpperCase() || att.mimeType}
                        </span>
                      )}
                      {att.size && (
                        <span className="text-[10px] text-slate-500">
                          {formatFileSize(att.size)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Download
                      className={clsx(
                        "w-4 h-4",
                        direction === "outbound" ? "text-blue-800" : "text-slate-600",
                      )}
                    />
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
                    : "bg-amber-50 text-amber-700 border-amber-200",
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
