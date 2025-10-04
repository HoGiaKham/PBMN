"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { formatMessageTime } from "@/lib/server"

interface Props {
  conversation?: FacebookConversation
}

export default function ConversationInfoSidebar({ conversation }: Props) {
  return (
    <aside className="border-l border-line p-4 bg-white">
      <h3 className="font-semibold text-lg mb-2">Thông tin</h3>
      {conversation ? (
        <div className="space-y-2 hidden"> 
          <p>
            <strong>Tên:</strong> {conversation.userName}
          </p>
          <p>
            <strong>Cập nhật:</strong> {formatMessageTime(conversation.updatedAt)}
          </p>
        </div>
      ) : (
        <p className="text-gray-500">Chưa chọn hội thoại.</p>
      )}
    </aside>
  )
}
