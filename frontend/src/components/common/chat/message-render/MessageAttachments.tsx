"use client"

import VoicePlayer from "@/components/common/VoicePlayer"
import { NormalizedAttachmentContainer, NormalizedAttachment } from "@/features/facebook/types"
import clsx from "clsx"
import Image from "next/image"
import GenericTemplate from "./GenericTemplate"

interface MessageAttachmentsProps {
  direction: "inbound" | "outbound"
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
              <div key={att.id}>
                <GenericTemplate
                  templateData={att.templateData}
                  direction={direction}
                />
              </div>
            )

          case "file":
            return (
              <div key={att.id} className="max-w-xs">
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={clsx(
                    "flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 hover:shadow-md group",
                    direction === "outbound"
                      ? "border-blue-400/30 bg-blue-500/10 hover:bg-blue-500/20"
                      : "border-slate-300 bg-white hover:bg-slate-50"
                  )}
                >
                  <div className={clsx(
                    "p-2.5 rounded-lg",
                    direction === "outbound" 
                      ? "bg-blue-500 group-hover:bg-blue-600"
                      : "bg-slate-200 group-hover:bg-slate-300"
                  )}>
                    <svg className={clsx(
                      "w-5 h-5",
                      direction === "outbound" ? "text-white" : "text-slate-600"
                    )} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={clsx(
                      "font-medium text-sm truncate",
                      direction === "outbound" ? "text-blue-700" : "text-slate-700"
                    )}>
                      {att.name || "Tệp đính kèm"}
                    </div>
                    {att.mimeType && (
                      <div className={clsx(
                        "text-xs mt-0.5",
                        direction === "outbound" ? "text-blue-600/80" : "text-slate-500"
                      )}>
                        {att.mimeType}
                      </div>
                    )}
                  </div>
                  <svg className={clsx(
                    "w-5 h-5 flex-shrink-0",
                    direction === "outbound" ? "text-blue-600" : "text-slate-400"
                  )} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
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
