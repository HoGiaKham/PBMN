"use client"

import { ChannelContext } from "@/context/ChannelContext"
import { getAllChannels } from "@/features/channel/services/channel-service"
import type { Channel } from "@/features/channel/types"
import type { ReactNode } from "react"
import { useEffect, useState } from "react"

export default function Layout({ children }: { children: ReactNode }) {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getAllChannels({ isActive: true })
        setChannels(data)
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
    <ChannelContext.Provider value={channels}>
      {loading ? (
        <div className="flex items-center justify-center h-full text-gray-500">
          <span className="animate-pulse">Đang tải danh sách kênh...</span>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center h-full text-red-500">{error}</div>
      ) : (
        children
      )}
    </ChannelContext.Provider>
  )
}
