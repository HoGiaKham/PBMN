'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useChannels } from '@/context/ChannelContext'

export default function ChatPage() {
  const channels = useChannels()
  const router = useRouter()

  useEffect(() => {
    if (channels.length > 0) {
      const firstChannelId = channels[0].id
      router.replace(`/chat/${firstChannelId}`)
    }
  }, [channels, router])

  if (channels.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        Bạn chưa có kênh nào được kết nối.
      </div>
    )
  }

  return null
}
