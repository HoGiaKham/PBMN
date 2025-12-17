import { httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"

export interface SendCommentDto {
  provider: string
  postId: string
  message: string
  channelId: string
  parentId?: string
  conversationId?: string
}

export interface LikeCommentDto {
  commentId: string
  channelId: string
}

export interface ReplyCommentDto {
  commentId: string
  message: string
  channelId: string
  postId?: string
}

export interface HideCommentDto {
  commentId: string
  channelId: string
  isHidden: boolean
}

export async function sendComment(payload: SendCommentDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>("/comments/send", {
    method: "POST",
    body: payload,
  })
}

export async function likeComment(payload: LikeCommentDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>("/comments/like", {
    method: "POST",
    body: payload,
  })
}

export async function replyComment(payload: ReplyCommentDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>("/comments/reply", {
    method: "POST",
    body: payload,
  })
}

export async function hideComment(payload: HideCommentDto): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>("/comments/hide", {
    method: "PUT",
    body: payload,
  })
}

export async function deleteComment(
  commentId: string,
  channelId: string,
): Promise<HttpResult> {
  return await httpRequest<{ success: boolean; message: string; data?: any }>(
    `/comments/${commentId}?channelId=${channelId}`,
    {
      method: "DELETE",
    },
  )
}


