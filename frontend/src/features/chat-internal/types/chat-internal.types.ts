export type ChatRoomType = "DIRECT" | "GROUP";

export interface ChatParticipantUser {
  id: number;
  fullName: string | null;
  username: string;
}

export interface ChatParticipantSummary {
  id: string;
  userId: number;
  isAdmin: boolean;
  user?: ChatParticipantUser | null;
}

export interface ChatRoomSummary {
  id: string;
  type: ChatRoomType;
  name?: string | null;
  description?: string | null;
  createdById: number;
  lastMessageAt?: string | null;
  participants: ChatParticipantSummary[];
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: number;
  content: string;
  messageType: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ChatMessageWithSender extends ChatMessage {
  sender?: ChatParticipantUser | null;
  readBy: ChatMessageReadReceipt[];
  unreadBy: ChatMessageReadReceipt[];
}

export interface ChatMessageReadReceipt {
  userId: number;
  fullName: string | null;
  username: string;
  readAt?: string;
}

export interface ConversationListItem {
  room: ChatRoomSummary;
  unreadCount: number;
  lastMessage?: ChatMessageWithSender;
}

export interface ConversationListResponse {
  page: number;
  limit: number;
  count: number;
  items: ConversationListItem[];
}

export interface ListConversationsQuery {
  keyword?: string;
  page?: number;
  limit?: number;
}

export interface FetchMessagesParams {
  limit?: number;
  beforeId?: string;
}

export interface SearchMembersParams {
  keyword?: string;
}

export interface ChatMemberSummary {
  id: number;
  fullName: string | null;
  username: string;
}

export interface CreateDirectConversationRequest {
  recipientId: number;
}

export interface CreateGroupConversationRequest {
  name: string;
  description?: string;
  memberIds: number[];
  joinCurrentUser?: boolean;
}

export interface UpdateGroupConversationRequest {
  name?: string;
  description?: string;
}

export interface ModifyParticipantsRequest {
  userIds: number[];
  makeAdmins?: boolean;
}

export interface SendMessageRequest {
  content: string;
  messageType?: string;
  metadata?: Record<string, unknown>;
}

export interface ChatMessageCreatedPayload {
  roomId: string;
  message: ChatMessageWithSender;
}

export interface ChatRoomCreatedPayload {
  roomId: string;
  type: ChatRoomType;
  participants: number[];
  name?: string | null;
}

export interface ChatGroupUpdatedPayload {
  roomId: string;
  name?: string | null;
  description?: string | null;
}

export interface ChatGroupDeletedPayload {
  roomId: string;
}

