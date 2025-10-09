"use client"

import { ChatEventProvider } from "@/context/ChatEventContext"
import { Channel } from "@/features/channel/types"
import { getGroupDetail } from "@/features/group-channel-chat/services/group-channel-chat.service"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { use, useEffect, useMemo, useState } from "react"
import GroupChatPage from "../components/GroupChatPage"

export default function MultiChatIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [groupChannelChat, setGroupChannelChat] = useState<GroupChannelChat | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!id) return
        const response = await getGroupDetail(Number(id))

        const channelRecord: Record<number, Channel> = response.channels.reduce((acc, channel) => {
          acc[channel.id] = channel
          return acc
        }, {} as Record<number, Channel>)

        response.channelMetadata = channelRecord

        setGroupChannelChat(response)
      } catch (error) {
        console.log(error)
      }
    }
    fetchData()
  }, [id])

  // Memoize channelIds để tránh re-render Provider
  const channelIds = useMemo(() => 
    groupChannelChat?.channels?.map(item => item.id) || [], 
    [groupChannelChat?.channels]
  )

  if (!groupChannelChat) return null

  return (
    <ChatEventProvider channelIds={channelIds}>
      <GroupChatPage groupChannelChat={groupChannelChat} />
    </ChatEventProvider>
  )
}
