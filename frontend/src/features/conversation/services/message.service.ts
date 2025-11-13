import { httpRequest } from "@/lib/server"
import { getRuntimeConfig } from "@/lib/server/getRuntimeConfig"
import { FacebookMessage, SendMessageDto, SendReceiptTemplateDto } from "../dtos"
import { HttpResult } from "@/lib/shared/types"

export async function syncMessages(conversationId: string): Promise<boolean> {
  return await httpRequest(`/facebook/messages/sync/${conversationId}`, {
    method: "POST",
  })
}

export async function getMessagesPaginated(
  conversationId: string,
  limit: number = 50,
  cursor?: Date,
): Promise<{ messages: FacebookMessage[]; hasMore: boolean }> {
  const params = new URLSearchParams()
  params.append("limit", limit.toString())
  if (cursor) {
    params.append("cursor", cursor.toISOString())
  }

  return await httpRequest(
    `/facebook/conversations/${conversationId}/messages?${params.toString()}`,
    { method: "GET" },
  )
}

export async function uploadAttachments(
  files: File[],
  channelId: string,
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

  if (data.success === false) {
    throw new Error(data.message || "Upload attachments thất bại")
  }

  return data.attachments as Array<{
    id: string
    type: "image" | "video" | "audio" | "file" | "template"
  }>
}

export async function sendMessage(payload: SendMessageDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>(
    "/facebook/messages/send",
    {
      method: "POST",
      body: payload,
    },
  )
}

export async function sendReceiptTemplate(payload: SendReceiptTemplateDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>(
    "/facebook/messages/send-receipt",
    {
      method: "POST",
      body: payload,
    },
  )
}


