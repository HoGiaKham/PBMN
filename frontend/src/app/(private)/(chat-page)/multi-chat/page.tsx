"use client"

import { useGroupChannelChats } from "@/context/GroupChannelChatContext"
import { useRouter } from "next/navigation"
import { useEffect } from "react"


export default function MultiChatPage() {
  const channels = useGroupChannelChats()
  const router = useRouter()

  useEffect(() => {
    if (channels.length > 0) {
      const firstChannelId = channels[0].id
      router.replace(`/multi-chat/${firstChannelId}`)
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
