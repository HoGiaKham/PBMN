"use client"

import { getChannelById } from "@/features/channel/services/channel-service"
import { Channel } from "@/features/channel/types"
import { use, useEffect, useState } from "react"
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

  if (!channel) return <div></div>

  return (
    <ChatEventProvider channelId={channel.id}>
      <ChatPage channel={channel} />
    </ChatEventProvider>
  )
}
