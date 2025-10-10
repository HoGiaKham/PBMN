export interface NormalizedAttachment {
  id: string;
  type: "image" | "video" | "file" | "audio" | "sticker" | "template";
  size: number | null;
  url: string | null;
  previewUrl?: string | null;
  mimeType?: string | null;
  name?: string | null;
  templateData?: any; // Dữ liệu template (generic_template, button_template, etc)
}
