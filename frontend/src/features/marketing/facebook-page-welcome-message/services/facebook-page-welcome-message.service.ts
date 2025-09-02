import { httpRequest } from "@/lib/server"

// ==== Types ====

// Entity trả về từ backend
export interface PageWelcomeMessage {
  id: number
  userId: number
  name: string
  config: Record<string, any>
  createdAt: string
  updatedAt: string
}

// Tạo mới
export interface CreatePageWelcomeMessageDto {
  name: string
  config: Record<string, any>
}

// Cập nhật
export interface UpdatePageWelcomeMessageDto {
  config: Record<string, any>
}

// ==== Services ====

// [GET] /facebook/page-welcome-message
export async function getPageWelcomeMessages(): Promise<PageWelcomeMessage[]> {
  return httpRequest(`/facebook/page-welcome-message`, {
    method: "GET",
  })
}

// [GET] /facebook/page-welcome-message/:id
export async function getPageWelcomeMessage(id: number): Promise<PageWelcomeMessage> {
  return httpRequest(`/facebook/page-welcome-message/${id}`, {
    method: "GET",
  })
}

// [POST] /facebook/page-welcome-message
export async function createPageWelcomeMessage(
  payload: CreatePageWelcomeMessageDto,
): Promise<PageWelcomeMessage> {
  return httpRequest(`/facebook/page-welcome-message`, {
    method: "POST",
    body: payload,
  })
}

// [PUT] /facebook/page-welcome-message/:id
export async function updatePageWelcomeMessage(
  id: number,
  payload: UpdatePageWelcomeMessageDto,
): Promise<PageWelcomeMessage> {
  return httpRequest(`/facebook/page-welcome-message/${id}`, {
    method: "PUT",
    body: payload,
  })
}

// [DELETE] /facebook/page-welcome-message/:id
export async function deletePageWelcomeMessage(id: number): Promise<{ success: boolean }> {
  return httpRequest(`/facebook/page-welcome-message/${id}`, {
    method: "DELETE",
  })
}
