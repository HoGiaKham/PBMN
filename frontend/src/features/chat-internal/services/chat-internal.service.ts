"use client";

import { buildQueryParams, httpRequest } from "@/lib/server";
import {
  ChatMemberSummary,
  ChatRoomSummary,
  ConversationListResponse,
  CreateDirectConversationRequest,
  CreateGroupConversationRequest,
  ListConversationsQuery,
  ModifyParticipantsRequest,
  SearchMembersParams,
  SendMessageRequest,
  UpdateGroupConversationRequest,
  ChatMessageWithSender,
  FetchMessagesParams,
} from "../types/chat-internal.types";

const BASE_PATH = "/chat-internal";

export async function getConversations(
  params?: ListConversationsQuery,
): Promise<ConversationListResponse> {
  const query = params ? buildQueryParams(params) : undefined;
  return httpRequest(`${BASE_PATH}/conversations`, {
    method: "GET",
    query,
  });
}

export async function searchChatMembers(
  params?: SearchMembersParams,
): Promise<ChatMemberSummary[]> {
  const query = params ? buildQueryParams(params) : undefined;
  return httpRequest(`${BASE_PATH}/members`, {
    method: "GET",
    query,
  });
}

export async function createDirectConversation(
  dto: CreateDirectConversationRequest,
): Promise<ChatRoomSummary> {
  return httpRequest(`${BASE_PATH}/conversations/direct`, {
    method: "POST",
    body: dto,
  });
}

export async function createGroupConversation(
  dto: CreateGroupConversationRequest,
): Promise<ChatRoomSummary> {
  return httpRequest(`${BASE_PATH}/conversations/group`, {
    method: "POST",
    body: dto,
  });
}

export async function updateGroupConversation(
  roomId: string,
  dto: UpdateGroupConversationRequest,
): Promise<ChatRoomSummary> {
  return httpRequest(`${BASE_PATH}/conversations/group/${roomId}`, {
    method: "PATCH",
    body: dto,
  });
}

export async function deleteGroupConversation(roomId: string): Promise<void> {
  await httpRequest(`${BASE_PATH}/conversations/group/${roomId}`, {
    method: "DELETE",
  });
}

export async function addParticipantsToConversation(
  roomId: string,
  dto: ModifyParticipantsRequest,
): Promise<void> {
  await httpRequest(`${BASE_PATH}/conversations/${roomId}/participants`, {
    method: "POST",
    body: dto,
  });
}

export async function removeParticipantsFromConversation(
  roomId: string,
  dto: ModifyParticipantsRequest,
): Promise<void> {
  await httpRequest(`${BASE_PATH}/conversations/${roomId}/participants`, {
    method: "DELETE",
    body: dto,
  });
}

export async function sendChatMessage(
  roomId: string,
  dto: SendMessageRequest,
): Promise<ChatMessageWithSender> {
  return httpRequest(`${BASE_PATH}/conversations/${roomId}/messages`, {
    method: "POST",
    body: dto,
  });
}

export async function fetchRoomMessages(
  roomId: string,
  params?: FetchMessagesParams,
): Promise<ChatMessageWithSender[]> {
  const query = params ? buildQueryParams(params) : undefined;
  return httpRequest(`${BASE_PATH}/conversations/${roomId}/messages`, {
    method: "GET",
    query,
  });
}

export async function markMessagesAsRead(
  roomId: string,
  payload: { messageIds?: string[]; upToMessageId?: string },
): Promise<{ updated: number }> {
  return httpRequest(`${BASE_PATH}/conversations/${roomId}/messages/read`, {
    method: "PATCH",
    body: payload,
  });
}

