"use client"

import { GroupChannelChatContext } from "@/context/GroupChannelChatContext"
import { getAllGroups } from "@/features/group-channel-chat/services/group-channel-chat.service"
import type { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import type { ReactNode } from "react"
import { useEffect, useState } from "react"

export default function Layout({ children }: { children: ReactNode }) {
  const [groupChannelChats, setGroupChannelChats] = useState<GroupChannelChat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getAllGroups()
        setGroupChannelChats(data)
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (err) {
        setError("Không thể tải danh sách kênh. Vui lòng thử lại.")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  return (
    <GroupChannelChatContext.Provider value={groupChannelChats}>
      {loading ? (
        <div className="flex items-center justify-center h-full text-gray-500">
          <span className="animate-pulse">Đang tải danh sách kênh...</span>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-full text-red-500">{error}</div>
      ) : (
        children
      )}
    </GroupChannelChatContext.Provider>
  )
}
