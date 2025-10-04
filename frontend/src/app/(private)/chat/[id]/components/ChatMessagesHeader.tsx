"use client"

import IconButton from "@/components/common/button/IconButton"
import { FacebookConversation } from "@/features/facebook/types"
import { RefreshCcw } from "lucide-react"

interface ChatHeaderProps {
  conversation?: FacebookConversation
  loading: boolean
  onReload: () => void
  onSync: () => void
}

export default function ChatMessageHeader({ conversation, loading, onSync, onReload }: ChatHeaderProps) {
  return (
    <div className="h-[60px] max-h-[60px] p-3 border-b border-line flex justify-between items-center">
      <div className="text-[1rem] font-semibold">
        {conversation?.userName || "Chưa chọn hội thoại"}
      </div>
      <div className="flex items-center gap-1.5">
        <IconButton
          onClick={onReload}
          disabled={loading}
          variant="outline"
          size="sm"
        >
          <RefreshCcw size={15} />
          Tải lại dữ liệu
        </IconButton>
        <IconButton
          onClick={onSync}
          disabled={loading}
          variant="primary"
          size="sm"
        >
          <RefreshCcw size={15} />
          {loading ? "Đang đồng bộ..." : "Đồng bộ tin nhắn Facebook"}
        </IconButton>
      </div>
    </div>
  )
}
