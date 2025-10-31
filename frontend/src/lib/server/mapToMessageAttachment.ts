import { MessageAttachment } from "@/features/conversation-quick-reply-template/types/quick-reply-template.type"
import { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

/**
 * Map UnifiedMediaFile → MessageAttachment
 * Format đúng với QuickReplyTemplate: {id, url, name, size, type, mimeType, attachmentId}
 * 
 * MessageAttachment format = Backend AttachmentInfo format
 * Không cần map lại khi gửi xuống backend, dùng trực tiếp
 * 
 * @param file - UnifiedMediaFile từ PageAttachmentModal
 * @returns MessageAttachment với đầy đủ: id, url, name, size, type, mimeType, attachmentId
 */
export function mapToMessageAttachment(file: UnifiedMediaFile): MessageAttachment {
  // Xác định type từ mimeType hoặc sourceType
  let type: "image" | "video" | "audio" | "file" = "file"
  
  if (file.mimeType?.startsWith("image/")) {
    type = "image"
  } else if (file.mimeType?.startsWith("video/")) {
    type = "video"
  } else if (file.mimeType?.startsWith("audio/")) {
    type = "audio"
  } else if (file.sourceType === "facebook-image") {
    type = "image"
  } else if (file.sourceType === "facebook-video") {
    type = "video"
  }

  return {
    id: Number(file.id), // Upload file ID (required)
    attachmentId: file.hash, // Facebook attachment ID nếu có (từ hash field)
    type,
    url: file.url, // MinIO relativePath (ví dụ: "facebook-attachments/761133633748494/2025/10/31/1761879579936-kl67nx.jpg")
    previewImage: file.previewImage, // Public URL để preview (optional)
    name: file.name,
    mimeType: file.mimeType,
    size: Number(file.size),
  }
}

