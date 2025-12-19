import { ChatRoom } from "../domain/entities/chat-room.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

export interface ConversationListItem {
  room: ChatRoom;
  unreadCount: number;
  lastMessage?: {
    id: string;
    content: string;
    messageType: string;
    createdAt: Date;
    senderId: string;
    sender?: Pick<User, "id" | "fullName" | "username">;
  };
}

export interface ConversationListResponse {
  page: number;
  limit: number;
  count: number;
  items: ConversationListItem[];
}
