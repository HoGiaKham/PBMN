"use client";

import { useCallback, useMemo } from "react";
import { useChatInternal } from "./ChatInternalContext";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";

interface MessageListProps {
  roomId: string;
  onBack: () => void;
}

export default function MessageList({ roomId, onBack }: MessageListProps) {
  const { messagesByRoom } = useChatInternal();
  const { currentUser } = useAuthStore();

  const messages = useMemo(() => messagesByRoom[roomId] ?? [], [messagesByRoom, roomId]);
  const currentUserId = currentUser?.id;

  const formatViewerName = useCallback(
    (receiptUserId: number, fullName: string | null | undefined, username: string) => {
      if (fullName) return fullName;
      if (username) return username;
      return `ID ${receiptUserId}`;
    },
    [],
  );

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
      <div className="md:hidden mb-3">
        <button
          onClick={onBack}
          className="text-xs text-primary underline underline-offset-2 hover:text-primary/80"
        >
          ← Trở về danh sách
        </button>
      </div>
      {messages.length === 0 && (
        <p className="text-sm text-gray-400 text-center mt-8">Chưa có tin nhắn nào</p>
      )}
      {messages.map((message) => {
        const mine = currentUserId ? message.senderId === currentUserId : false;
        const readByOthers = message.readBy.filter(
          (receipt) => receipt.userId !== message.senderId,
        );
        const viewerHasSeen = currentUserId
          ? message.readBy.some((receipt) => receipt.userId === currentUserId)
          : false;
        const unreadByViewer = !mine && currentUserId != null && !viewerHasSeen;
        const readSummary = mine
          ? readByOthers.length
            ? `Đã xem bởi ${readByOthers
                .slice(0, 3)
                .map((receipt) =>
                  formatViewerName(receipt.userId, receipt.fullName, receipt.username),
                )
                .join(", ")}${readByOthers.length > 3 ? ` (+${readByOthers.length - 3})` : ""}`
            : undefined
          : viewerHasSeen
            ? "Đã xem"
            : undefined;

        return (
          <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[75%]">
              <div
                className={`px-3 py-2 rounded-lg text-sm ${
                  mine
                    ? "bg-primary text-white rounded-br-none"
                    : "bg-gray-100 text-gray-800 rounded-bl-none"
                }`}
              >
                {message.content}
                {unreadByViewer && (
                  <span className="mt-1 text-[0.65rem] text-red-500 font-semibold block">
                    Chưa đọc
                  </span>
                )}
              </div>
              {readSummary && (
                <p className="mt-1 text-[0.65rem] text-gray-400 text-right">{readSummary}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

