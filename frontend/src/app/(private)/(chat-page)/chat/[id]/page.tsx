"use client"

import ChatMessage from "@/components/common/chat/chat-section/ChatMessage"
import ChatMessageHeader from "@/components/common/chat/chat-section/ChatMessagesHeader"
import ChatHeaderFilters from "@/components/common/chat/shared/ChatHeaderFilters"
import { ConversationSidebar } from "@/components/common/chat/conversation-sidebar/ConversationSidebar"
import ChannelDropdown from "@/components/common/chat/shared/ChannelDropdown"
import ConversationInfoSidebar from "@/components/common/chat/shared/ConversationInfoSidebar"
import { useChannels } from "@/context/ChannelContext"
import { ChannelSettingsProvider } from "@/context/ChannelSettingsContext"
import { ChatEventProvider } from "@/context/ChatEventContext"
import { ConversationsProvider, useConversationsContext } from "@/context/ConversationsContext"
import { useHeader } from "@/context/HeaderContext"
import { MessageProvider } from "@/context/MessageContext"
import { getChannelById } from "@/features/channel/services/channel-service"
import { Channel } from "@/features/channel/types"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react"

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

  const channelIds = useMemo(() => (channel ? [channel.id] : []), [channel])

  if (!channel) return null

  return (
    <ChatEventProvider channelIds={channelIds}>
      <ChannelSettingsProvider channelIds={channelIds}>
        <ConversationsProvider channelIds={channelIds}>
          <MessageProvider>
            <ChatPageContent channel={channel} />
          </MessageProvider>
        </ConversationsProvider>
      </ChannelSettingsProvider>
    </ChatEventProvider>
  )
}

function ChatPageContent({ channel }: { channel: Channel }) {
  const router = useRouter()
  const channels = useChannels()
  const conversationsContext = useConversationsContext()
  const {
    selectedConversation,
    selectedId,
    isLoading,
    handleSync,
    setSelectedId,
  } = conversationsContext
  const { setHeaderContent } = useHeader()

  const channelMetadata: Record<number, Channel> = useMemo(() => {
    return { [channel.id]: channel }
  }, [channel])

  // Set header content cho trang chat - truyền context vào component
  useLayoutEffect(() => {
    // Truyền context vào component vì header nằm ngoài ConversationsProvider tree
    setHeaderContent(<ChatHeaderFilters context={conversationsContext} />)

    // Cleanup: reset về null khi unmount
    return () => {
      setHeaderContent(null)
    }
  }, [setHeaderContent, conversationsContext])

  const handleSelectConversation = useCallback(
    (id: number, _metadata: any) => {
      setSelectedId(id)
    },
    [setSelectedId],
  )

  const handleChannelChange = useMemo(
    () => (channelId: number) => router.push(`/chat/${channelId}`),
    [router],
  )

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full flex text-sm">
      <ConversationSidebar
        headerAvatar={
          <Image
            src={getFacebookPictureUrl(channel.providerId)}
            alt="Provider"
            width={40}
            height={40}
            className="rounded-df"
          />
        }
        headerTitle={channel.providerName}
        headerSubtitle={`ID: ${channel.providerId}`}
        dropdownContent={(open, onClose, triggerRef) => (
          <ChannelDropdown
            open={open}
            channels={channels}
            currentChannelId={channel.id}
            onSelect={handleChannelChange}
            onClose={onClose}
            triggerRef={triggerRef}
          />
        )}
        channelMetadata={channelMetadata}
      />

      <main className="flex-1 flex flex-col h-full min-h-full overflow-hidden">
        <ChatMessageHeader conversation={selectedConversation} />
        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={channel.id}
          channelMetadata={channelMetadata}
        />
      </main>

      <ConversationInfoSidebar
        conversation={selectedConversation}
        loading={isLoading}
        onSync={handleSync}
      />
    </div>
  )
}
