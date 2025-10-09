"use client"

import { getChannelById } from "@/features/channel/services/channel-service"
import { Channel } from "@/features/channel/types"
import { use, useEffect, useMemo, useState } from "react"
import ChatPage from "../components/ChatPage"
import { ChatEventProvider } from "@/context/ChatEventContext"

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [channel, setChannel] = useState<Channel | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!id) return
        const response = await getChannelById(id)
        setChannel(response)
      } catch (error) {
        console.log(error)
      }
    }
    fetchData()
  }, [id])

  // Memoize channelIds để tránh re-render Provider
  const channelIds = useMemo(() => 
    channel ? [channel.id] : [], 
    [channel]
  )

  if (!channel) return null

  return (
    <ChatEventProvider channelIds={channelIds}>
      <ChatPage channel={channel} />
    </ChatEventProvider>
  )
}
