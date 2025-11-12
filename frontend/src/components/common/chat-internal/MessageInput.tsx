"use client";

import { FormEvent, useState } from "react";
import { LuSend } from "react-icons/lu";
import { useChatInternal } from "./ChatInternalContext";

interface MessageInputProps {
  roomId: string;
}

export default function MessageInput({ roomId }: MessageInputProps) {
  const { sendMessage } = useChatInternal();
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;

    setIsSending(true);
    try {
      await sendMessage(roomId, { content: message.trim() });
      setMessage("");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border-t border-line p-3 flex items-center gap-2">
      <input
        type="text"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Nhập tin nhắn..."
        className="flex-1 border border-line rounded-md px-3 py-2 text-sm focus:outline-primary"
        disabled={isSending}
      />
      <button
        type="submit"
        disabled={isSending || !message.trim()}
        className="p-2 rounded-md bg-primary text-white hover:bg-primary/90 disabled:bg-gray-200 disabled:text-gray-400"
      >
        <LuSend size={18} />
      </button>
    </form>
  );
}

