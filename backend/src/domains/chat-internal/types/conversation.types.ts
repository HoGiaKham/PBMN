import { ChatRoom } from "../entities/chat-room.entity";
import { User } from "src/domains/users/entities/user.entity";

export interface ConversationListItem {
  room: ChatRoom;
  unreadCount: number;
  lastMessage?: {
    id: string;
    content: string;
    messageType: string;
    createdAt: Date;
    senderId: number;
    sender?: Pick<User, "id" | "fullName" | "username">;
  };
}

export interface ConversationListResponse {
  page: number;
  limit: number;
  count: number;
  items: ConversationListItem[];
}

