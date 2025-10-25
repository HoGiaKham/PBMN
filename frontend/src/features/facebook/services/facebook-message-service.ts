import { httpRequest } from "@/lib/server"
import { getRuntimeConfig } from "@/lib/server/getRuntimeConfig"
import { FacebookMessage, SendFacebookMessageDto } from "../dto"
import { HttpResult } from "@/lib/shared/types"

export interface SendReceiptTemplateDto {
  psid: string
  conversationId: number
  channelId: number
  recipient_name: string
  order_number: string
  currency: string
  payment_method?: string
  summary: {
    total_cost: number
    subtotal?: number
    shipping_cost?: number
    total_tax?: number
  }
  elements: Array<{
    title: string
    quantity: number
    price: number
    subtitle?: string
    image_url?: string
  }>
  address?: {
    street_1?: string
    street_2?: string
    city?: string
    postal_code?: string
    state?: string
    country?: string
  }
}

/**
 * Đồng bộ tin nhắn từ Facebook cho một conversation
 * Lấy toàn bộ messages từ Facebook API và lưu vào database
 */
export async function syncFacebookMessages(conversationId: number): Promise<boolean> {
  return await httpRequest(`/facebook/messages/sync/${conversationId}`, {
    method: "POST",
  })
}

/**
 * Lấy danh sách tin nhắn của một conversation từ database với pagination
 * Sắp xếp theo thời gian (mới → cũ trong API, reverse ở frontend để hiển thị cũ → mới)
 * 
 * @param conversationId - ID của conversation
 * @param limit - Số lượng messages tối đa (mặc định 50)
 * @param cursor - sentAt timestamp để load messages cũ hơn
 * @returns { messages: FacebookMessage[], hasMore: boolean }
 */
export async function getFacebookMessagesPaginated(
  conversationId: number,
  limit: number = 50,
  cursor?: Date,
): Promise<{ messages: FacebookMessage[]; hasMore: boolean }> {
  const params = new URLSearchParams()
  params.append("limit", limit.toString())
  if (cursor) {
    params.append("cursor", cursor.toISOString())
  }

  return await httpRequest(
    `/facebook/messages/conversation/${conversationId}?${params.toString()}`,
    { method: "GET" },
  )
}

/**
 * Lấy danh sách tin nhắn của một conversation từ database (legacy - không phân trang)
 * @deprecated Sử dụng getFacebookMessagesPaginated thay thế
 */
export async function getFacebookMessages(conversationId: number): Promise<FacebookMessage[]> {
  return await httpRequest(`/facebook/messages/conversation/${conversationId}`, { method: "GET" })
}

/**
 * Upload attachments lên Facebook qua backend
 *
 * Flow:
 * 1. Upload files qua multipart/form-data
 * 2. Backend upload lên Facebook Attachment Upload API
 * 3. Return array of {id, type} để dùng khi gửi message
 *
 * @param files - Array of File objects từ input
 * @param channelId - Channel ID để lấy pageId và accessToken
 * @returns Array of attachment info với ID và type
 */
export async function uploadFacebookAttachments(
  files: File[],
  channelId: number,
): Promise<Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template" }>> {
  const { API_BASE_URL } = getRuntimeConfig<{ API_BASE_URL: string | null }>()
  if (!API_BASE_URL) throw new Error("API_BASE_URL is not configured")

  const formData = new FormData()
  files.forEach((file) => {
    formData.append("files", file)
  })

  const url = `${API_BASE_URL.replace(/\/+$/, "")}/facebook/messages/upload-attachments/${channelId}`

  const res = await fetch(url, {
    method: "POST",
    credentials: "include",
    body: formData,
  })

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}))
    throw new Error(errorData.message || "Upload attachments thất bại")
  }

  const data = await res.json()

  // Check success: false format
  if (data.success === false) {
    throw new Error(data.message || "Upload attachments thất bại")
  }

  return data.attachments as Array<{
    id: string
    type: "image" | "video" | "audio" | "file" | "template"
  }>
}

/**
 * Gửi tin nhắn Facebook Messenger
 *
 * Flow:
 * 1. Gửi text message (nếu có)
 * 2. Gửi attachments (nếu có) - mỗi attachment = 1 message riêng
 * 3. Backend lấy lại attachment details từ Facebook
 * 4. Lưu vào DB với đầy đủ thông tin
 * 5. Emit socket cho real-time update
 *
 * @param payload - { psid, message?, conversationId, channelId, attachments? }
 * @returns true nếu gửi thành công
 */
export async function sendFacebookMessage(payload: SendFacebookMessageDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>(
    "/facebook/messages/send",
    {
      method: "POST",
      body: payload,
    },
  )
}

/**
 * Gửi receipt template tới Facebook Messenger
 *
 * Flow:
 * 1. Gửi receipt template với đầy đủ thông tin đơn hàng
 * 2. Backend tạo receipt template payload và gửi tới Facebook
 * 3. Lưu message vào DB
 * 4. Emit socket cho real-time update
 *
 * @param payload - Receipt template data
 * @returns HttpResult với success, message, data
 */
export async function sendReceiptTemplate(payload: SendReceiptTemplateDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>(
    "/facebook/messages/send-receipt",
    {
      method: "POST",
      body: payload,
    },
  )
}
