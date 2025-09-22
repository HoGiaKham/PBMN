import { FacebookUser } from "src/domains/facebook-domain/facebook/types/facebook-user.type";

export interface FacebookParticipantList {
  data: FacebookUser[];
}

export interface FacebookConversation {
  can_reply: boolean;
  former_participants: FacebookParticipantList;
  id: string;
  is_subscribed: boolean;
  link: string;
  message_count: number;
  senders: FacebookParticipantList;
  snippet: string;
  unread_count: number;
  participants: FacebookParticipantList;
  scoped_thread_key: string;
  updated_time: string;
}
