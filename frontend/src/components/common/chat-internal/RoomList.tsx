"use client";
import { ConversationListItem } from "@/features/chat-internal/types/chat-internal.types";
import RoomItem from "./RoomItem";

export default function RoomList({
  rooms,
  onSelect,
  activeRoomId,
}: {
  rooms: ConversationListItem[];
  onSelect: (id: string) => void;
  activeRoomId?: string | null;
}) {
  return (
    <div className="flex-1 overflow-y-auto scrollbar-hide">
      {rooms.map((conversation) => (
        <RoomItem
          key={conversation.room.id}
          conversation={conversation}
          active={conversation.room.id === activeRoomId}
          onClick={() => onSelect(conversation.room.id)}
        />
      ))}
      {rooms.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-6">Không có phòng nào</p>
      )}
    </div>
  );
}
