"use client"

import { AvatarGroupChannelChatCompact } from "@/components/common/AvatarGroupList"
import ChatMessage from "@/components/common/chat/chat-section/ChatMessage"
import ChatMessageHeader from "@/components/common/chat/chat-section/ChatMessagesHeader"
import { ConversationSidebar } from "@/components/common/chat/conversation-sidebar/ConversationSidebar"
import ChatHeaderFilters from "@/components/common/chat/shared/ChatHeaderFilters"
import ConversationInfoSidebar from "@/components/common/chat/shared/ConversationInfoSidebar"
import GroupChannelChatDropdown from "@/components/common/chat/shared/GroupChannelChatDropdown"
import { ChannelSettingsProvider } from "@/context/ChannelSettingsContext"
import { ChatEventProvider } from "@/context/ChatEventContext"
import { ConversationsProvider, useConversationsContext } from "@/context/ConversationsContext"
import { useGroupChannelChats } from "@/context/GroupChannelChatContext"
import { useHeader } from "@/context/HeaderContext"
import { MessageProvider } from "@/context/MessageContext"
import { Channel } from "@/features/channel/types"
import { getGroupDetail } from "@/features/group-channel-chat/services/group-channel-chat.service"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { useRouter } from "next/navigation"
import { use, useEffect, useLayoutEffect, useMemo, useState } from "react"

export default function MultiChatIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [groupChannelChat, setGroupChannelChat] = useState<GroupChannelChat | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!id) return
        const response = await getGroupDetail(Number(id))

        const channelRecord: Record<number, Channel> = response.channels.reduce(
          (acc, channel) => {
            acc[channel.id] = channel
            return acc
          },
          {} as Record<number, Channel>,
        )

        response.channelMetadata = channelRecord
        setGroupChannelChat(response)
      } catch (error) {
        console.log(error)
      }
    }
    fetchData()
  }, [id])

  const channelIds = useMemo(
    () => groupChannelChat?.channels?.map((item) => item.id) || [],
    [groupChannelChat?.channels],
  )

  if (!groupChannelChat) return null

  return (
    <ChatEventProvider channelIds={channelIds}>
      <ChannelSettingsProvider channelIds={channelIds}>
        <ConversationsProvider channelIds={channelIds}>
          <MessageProvider>
            <GroupChatPageMain groupChannelChat={groupChannelChat} />
          </MessageProvider>
        </ConversationsProvider>
      </ChannelSettingsProvider>
    </ChatEventProvider>
  )
}

function GroupChatPageMain({ groupChannelChat }: { groupChannelChat: GroupChannelChat }) {
  const router = useRouter()
  const { setHeaderContent } = useHeader()
  const conversationsContext = useConversationsContext()
  const groupChannelChats = useGroupChannelChats()
  const {
    selectedConversation,
    selectedId,
    isLoading,
    handleSync,
  } = useConversationsContext()

  // Set header content cho trang chat - truyền context vào component
  useLayoutEffect(() => {
    // Truyền context vào component vì header nằm ngoài ConversationsProvider tree
    setHeaderContent(<ChatHeaderFilters context={conversationsContext} />)

    // Cleanup: reset về null khi unmount
    return () => {
      setHeaderContent(null)
    }
  }, [setHeaderContent, conversationsContext])

  const handleChannelChange = useMemo(
    () => (channelId: number) => router.push(`/multi-chat/${channelId}`),
    [router],
  )

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full flex text-sm">
      <ConversationSidebar
        headerAvatar={<AvatarGroupChannelChatCompact items={groupChannelChat.channels} />}
        headerTitle={groupChannelChat.name}
        dropdownContent={(open, onClose, triggerRef) => (
          <GroupChannelChatDropdown
            open={open}
            groupChannelChats={groupChannelChats}
            currentChannelId={groupChannelChat.id}
            onSelect={handleChannelChange}
            onClose={onClose}
            triggerRef={triggerRef}
          />
        )}
        channelMetadata={groupChannelChat.channelMetadata}
      />

      <main className="flex-1 flex flex-col h-full min-h-full overflow-hidden">
        <ChatMessageHeader conversation={selectedConversation} />
        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={selectedConversation?.channelId}
          channelMetadata={groupChannelChat.channelMetadata}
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
