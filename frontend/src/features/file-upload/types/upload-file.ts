export interface UploadFile {
  id: number
  bucket: string
  destination?: string | null
  filename: string
  originalName: string
  mimeType: string
  size: number
  extension: string
  relativePath: string
  userId?: number | null
  hash?: string | null
  createdAt: string  // chú ý: khi trả về qua API sẽ là string (ISO date)
  updatedAt: string
  url?: string       // tuỳ backend có trả thêm URL public hay không
}
