import { httpRequest } from "@/lib/server"
import { getRuntimeConfig } from "@/lib/server/getRuntimeConfig"
import { FacebookMessage } from "../types"
import { SendFacebookMessageDto } from "../dto"

/**
 * Đồng bộ tin nhắn trong 1 cuộc hội thoại
 */
export async function syncFacebookMessages(conversationId: number): Promise<boolean> {
  return await httpRequest(`/facebook/messages/sync/${conversationId}`, {
    method: "POST",
  })
}

/**
 * Đồng bộ tin nhắn trong 1 cuộc hội thoại
 */
export async function getFacebookMessages(conversationId: number): Promise<FacebookMessage[]> {
  return await httpRequest(`/facebook/messages/conversation/${conversationId}`, { method: "GET" })
}

/**
 * Upload attachments lên Facebook qua backend
 * Returns array of Facebook attachments with ID and type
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
  return data.attachments as Array<{ id: string; type: "image" | "video" | "audio" | "file" | "template" }>
}

/**
 * Gửi tin nhắn Facebook
 */
export async function sendFacebookMessage(payload: SendFacebookMessageDto): Promise<boolean> {
  return await httpRequest("/facebook/messages/send", {
    method: "POST",
    body: payload,
  })
}
