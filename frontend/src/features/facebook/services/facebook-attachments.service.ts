import httpRequest, { httpUploadRequest } from "@/lib/server/httpRequest"
import { NormalizedAttachment } from "../dto"

export interface FacebookAttachment {
  id: string
  type: "image" | "video" | "audio" | "file"
  url?: string
  name?: string
  mimeType?: string
  size?: number
}

export interface UploadFileMetadata {
  id: number
  bucket: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  relativePath: string
  userId: number | null
  extension: string
  destination: string
  hash?: string | null // Facebook attachment ID
  createdAt: string
  updatedAt: string
}

/**
 * Upload files lên Facebook Message Attachments
 *
 * @param files - Array of File objects to upload
 * @param pageId - Facebook Page ID
 * @param accessToken - Page Access Token
 * @returns Array of uploaded attachments with Facebook attachment IDs
 */
export const uploadFacebookMessageAttachments = async (
  files: File[],
  pageId: string,
  accessToken: string,
): Promise<FacebookAttachment[]> => {
  const formData = new FormData()

  // Append files với key "files"
  files.forEach((file) => {
    console.log(file.name)

    formData.append("files", file)
  })

  // Append pageId và accessToken
  formData.append("pageId", pageId)
  formData.append("accessToken", accessToken)

  // Sử dụng httpUploadRequest - utility chung cho upload files
  const response = await httpUploadRequest<{
    success: boolean
    count: number
    attachments: FacebookAttachment[]
  }>("/facebook/attachments/message-attachments", formData)

  return response.attachments
}

/**
 * Lấy metadata của attachments theo message ID
 *
 * @param messageId - Facebook message ID
 * @param accessToken - Page Access Token
 * @returns Array of normalized attachments từ Facebook API
 */
export const getAttachmentsMetadata = async (
  messageId: string,
  accessToken: string,
): Promise<NormalizedAttachment[]> => {
  const response = await httpRequest<{
    count: number
    attachments: NormalizedAttachment[]
  }>(`/facebook/attachments/metadata/${messageId}?accessToken=${encodeURIComponent(accessToken)}`, {
    method: "GET",
  })

  return response.attachments || []
}

/**
 * Lấy danh sách files đã upload của user (destination=facebook-attachment)
 *
 * @returns Array of uploaded files
 */
/**
 * Lấy danh sách attachments đã upload của một Facebook page
 * Mỗi page có attachment IDs riêng, không thể dùng chung
 * Sắp xếp theo mới nhất trước, limit 100 files
 *
 * @param pageId - Facebook Page ID
 * @returns Danh sách attachments của page đó
 */
export const getPageAttachments = async (pageId: string): Promise<UploadFileMetadata[]> => {
  const response = await httpRequest<{ count: number; attachments: UploadFileMetadata[] }>(
    `/facebook/attachments/page?pageId=${pageId}`,
    { method: "GET" },
  )
  return response.attachments
}

/**
 * @deprecated Sử dụng getPageAttachments thay thế
 */
export const getUserUploadedAttachments = async (): Promise<UploadFileMetadata[]> => {
  return httpRequest<UploadFileMetadata[]>("/upload?destination=facebook-attachment", {
    method: "GET",
  })
}
