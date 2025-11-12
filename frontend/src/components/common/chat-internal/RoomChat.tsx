"use client";

import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import { ConversationListItem } from "@/features/chat-internal/types/chat-internal.types";

export default function RoomChat({
  conversation,
  onBack,
}: {
  conversation: ConversationListItem;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <MessageList roomId={conversation.room.id} onBack={onBack} />
      <MessageInput roomId={conversation.room.id} />
    </div>
  );
}
