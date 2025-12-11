export interface NormalizedAttachment {
  id: string; // Message ID (mid) hoặc attachment ID - tùy context
  type: "image" | "video" | "file" | "audio" | "sticker" | "template";
  size: number | null;
  url: string | null;
  previewUrl?: string | null;
  mimeType?: string | null;
  name?: string | null;
  attachmentId?: string | null; // Facebook attachment_id (nếu có)
  templateData?: any; // Dữ liệu template (generic_template, button_template, etc)
}

