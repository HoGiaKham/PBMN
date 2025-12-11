import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface UploadFile extends IdentifiableEntity, TimestampedEntity {
  bucket: string
  destination?: string | null
  filename: string
  originalName: string
  mimeType: string
  size: number
  extension: string
  relativePath: string
  userId?: string | null
  hash?: string | null
  url?: string
}
