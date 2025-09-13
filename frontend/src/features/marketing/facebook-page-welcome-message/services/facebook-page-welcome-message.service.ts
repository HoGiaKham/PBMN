import { httpRequest } from "@/lib/server"
import { PageWelcomeMessage } from "../types"
import { CreateOrUpdatePageWelcomeMessageDto } from "../dto"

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

// [POST] /facebook/page-welcome-message  (tạo hoặc cập nhật tùy theo có id hay không)
export async function createOrUpdatePageWelcomeMessage(
  payload: CreateOrUpdatePageWelcomeMessageDto,
): Promise<PageWelcomeMessage> {
  return httpRequest(`/facebook/page-welcome-message`, {
    method: "POST",
    body: payload,
  })
}

// [DELETE] /facebook/page-welcome-message/:id
export async function deletePageWelcomeMessage(id: number): Promise<{ success: boolean }> {
  return httpRequest(`/facebook/page-welcome-message/${id}`, {
    method: "DELETE",
  })
}
