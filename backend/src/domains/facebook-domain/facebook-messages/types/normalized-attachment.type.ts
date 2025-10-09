export interface NormalizedAttachment {
  id: string;
  type: "image" | "video" | "file" | "audio" | "sticker";
  size: number | null;
  url: string | null;
  previewUrl?: string | null;
  mimeType?: string | null;
  name?: string | null;
}
