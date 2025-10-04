import { FacebookAttachmentRaw } from "@/features/facebook/types"

export type AttachmentKind = "image" | "video" | "sticker" | "file" | "unknown"

export function getAttachmentKind(att: FacebookAttachmentRaw): AttachmentKind {
  if (att.video_data?.url || att.mime_type?.startsWith("video/")) return "video"
  if (att.image_data?.render_as_sticker || att.sticker_data?.url) return "sticker"
  if (att.image_data?.url || att.mime_type?.startsWith("image/")) return "image"
  if (att.file_url || att.mime_type) return "file"
  return "unknown"
}

export function getAttachmentUrls(att: FacebookAttachmentRaw): {
  url: string
  previewUrl?: string
} {
  if (att.video_data?.url) {
    return { url: att.video_data.url, previewUrl: att.video_data.preview_url }
  }
  if (att.image_data?.url) {
    return { url: att.image_data.url, previewUrl: att.image_data.preview_url }
  }
  if (att.sticker_data?.url) {
    return { url: att.sticker_data.url }
  }
  if (att.file_url) {
    return { url: att.file_url }
  }
  return { url: "" }
}
