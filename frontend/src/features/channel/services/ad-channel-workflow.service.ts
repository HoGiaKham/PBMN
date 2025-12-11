import type { Workflow } from "@/features/workflow/types"
import { httpRequest } from "@/lib/server"

/**
 * Lấy danh sách workflows gán vào 1 adChannel
 */
export async function getWorkflowsForAdChannel(channelId: string): Promise<Workflow[]> {
  return await httpRequest(`/ad-channel-workflows/${channelId}/workflows`, {
    method: "GET",
  })
}

/**
 * Gán một workflow vào adChannel
 */
export async function addWorkflowToAdChannel(channelId: string, workflowId: string): Promise<any> {
  return await httpRequest(`/ad-channel-workflows/${channelId}/workflows/${workflowId}`, {
    method: "POST",
  })
}

/**
 * Gỡ một workflow khỏi adChannel
 */
export async function removeWorkflowFromAdChannel(
  channelId: string,
  workflowId: string,
): Promise<any> {
  return await httpRequest(`/ad-channel-workflows/${channelId}/workflows/${workflowId}`, {
    method: "DELETE",
  })
}
