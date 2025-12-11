import { buildQueryParams, httpRequest } from "@/lib/server"
import type { PageWelcomeMessage } from "../types"
import type { CreateOrUpdatePageWelcomeMessageDto } from "../dto"
import type { PaginatedResult } from "@/lib/shared/types"

// [GET] /page-welcome-message
export async function getPageWelcomeMessages(
  page = 1,
  limit = 10,
): Promise<PaginatedResult<PageWelcomeMessage>> {
  const query = buildQueryParams({ page, limit })
  return httpRequest(`/page-welcome-message`, {
    method: "GET",
    query,
  })
}

// [GET] /page-welcome-message/:id
export async function getPageWelcomeMessage(id: string): Promise<PageWelcomeMessage> {
  return httpRequest(`/page-welcome-message/${id}`, {
    method: "GET",
  })
}

// [POST] /page-welcome-message  (tạo hoặc cập nhật tùy theo có id hay không)
export async function createOrUpdatePageWelcomeMessage(
  payload: CreateOrUpdatePageWelcomeMessageDto,
): Promise<PageWelcomeMessage> {
  return httpRequest(`/page-welcome-message`, {
    method: "POST",
    body: payload,
  })
}

// [DELETE] /page-welcome-message/:id
export async function deletePageWelcomeMessage(id: string): Promise<{ success: boolean }> {
  return httpRequest(`/page-welcome-message/${id}`, {
    method: "DELETE",
  })
}
