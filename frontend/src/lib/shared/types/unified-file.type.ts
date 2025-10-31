export interface UnifiedMediaFile {
  id: string | number
  name: string
  mimeType?: string
  size?: number
  url?: string
  hash?: string
  previewImage?: string
  sourceType: "system" | "facebook-video" | "facebook-image"
}
