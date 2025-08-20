'use client'

import { FacebookConversation } from '@/features/facebook/types'
import { Info } from 'lucide-react'

interface ChatHeaderProps {
  conversation?: FacebookConversation
  loading: boolean
  onSync: () => void
}

export default function ChatMessageHeader({ conversation, loading, onSync }: ChatHeaderProps) {
  return (
    <div className="h-[60px] max-h-[60px] p-4 border-b border-line flex justify-between items-center">
      <div className="font-semibold">{conversation?.userName || 'Chưa chọn hội thoại'}</div>
      <div className="flex items-center gap-2">
        <Info className="w-5 h-5 text-gray-500" />
        <button
          onClick={onSync}
          disabled={loading}
          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded"
        >
          {loading ? 'Đang đồng bộ...' : 'Đồng bộ từ Facebook'}
        </button>
      </div>
    </div>
  )
}
