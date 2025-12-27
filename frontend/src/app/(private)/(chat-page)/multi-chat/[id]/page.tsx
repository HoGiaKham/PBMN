"use client"

import { AvatarGroupChannelChatCompact } from "@/components/common/AvatarGroupList"
import ChatMessage from "@/components/common/chat/chat-section/ChatMessage"
import ChatMessageHeader from "@/components/common/chat/chat-section/ChatMessagesHeader"
import ChatHeaderFilters from "@/components/common/chat/conversation-filter/ChatHeaderFilters"
import ConversationSidebarInfo from "@/components/common/chat/conversation-sidebar-info/ConversationSidebarInfo"
import { ConversationSidebar } from "@/components/common/chat/conversation-sidebar/ConversationSidebar"
import ChatPageSkeleton from "@/components/common/chat/shared/ChatPageSkeleton"
import GroupChannelChatDropdown from "@/components/common/chat/shared/GroupChannelChatDropdown"
import { ChannelSettingsProvider } from "@/context/ChannelSettingsContext"
import { ChatEventProvider } from "@/context/ChatEventContext"
import { ConversationsProvider, useConversationsContext } from "@/context/ConversationsContext"
import { useGroupChannelChats } from "@/context/GroupChannelChatContext"
import { useHeader } from "@/context/HeaderContext"
import { MessageProvider } from "@/context/MessageContext"
import type { Channel } from "@/features/channel/types"
import { getGroupDetail } from "@/features/group-channel-chat/services/group-channel-chat.service"
import type { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import clsx from "clsx"
import { useRouter } from "next/navigation"
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

const SIDEBAR_OVERLAY_BREAKPOINT = 1440

export default function MultiChatIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [groupChannelChat, setGroupChannelChat] = useState<GroupChannelChat | null>(null)
  const [isOpenSidebarInfo, setIsOpenSidebarInfo] = useState(true)
  const [isSidebarInfoOverlay, setIsSidebarInfoOverlay] = useState(false)
  const hasUserAdjustedSidebarRef = useRef(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!id) return
        const response = await getGroupDetail(id)

        const channelRecord: Record<string, Channel> = response.channels.reduce(
          (acc, channel) => {
            acc[String(channel.id)] = channel
            return acc
          },
          {} as Record<string, Channel>,
        )

        response.channelMetadata = channelRecord
        setGroupChannelChat(response)
      } catch (error) {
        console.log(error)
      }
    }
    fetchData()
  }, [id])

  useLayoutEffect(() => {
    if (typeof window === "undefined") return

    const mediaQuery = window.matchMedia(`(max-width: ${SIDEBAR_OVERLAY_BREAKPOINT}px)`)

    const applySidebarMode = (matches: boolean) => {
      setIsSidebarInfoOverlay(matches)
      if (!hasUserAdjustedSidebarRef.current) {
        setIsOpenSidebarInfo(!matches)
      }
    }

    applySidebarMode(mediaQuery.matches)

    const handleChange = (event: MediaQueryListEvent) => {
      applySidebarMode(event.matches)
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [])

  const handleToggleSidebarInfo = useCallback(() => {
    hasUserAdjustedSidebarRef.current = true
    setIsOpenSidebarInfo((prev) => !prev)
  }, [])

  const handleCloseSidebarInfo = useCallback(() => {
    hasUserAdjustedSidebarRef.current = true
    setIsOpenSidebarInfo(false)
  }, [])

  const channelIds = useMemo(
    () => groupChannelChat?.channels?.map((item) => String(item.id)) || [],
    [groupChannelChat?.channels],
  )

  if (!groupChannelChat) return <ChatPageSkeleton />

  return (
    <ChatEventProvider channelIds={channelIds}>
      <ChannelSettingsProvider channelIds={channelIds}>
        <ConversationsProvider id={id} type="group">
          <MessageProvider>
            <GroupChatPageMain
              groupChannelChat={groupChannelChat}
              isSidebarInfoOpen={isOpenSidebarInfo}
              isSidebarInfoOverlay={isSidebarInfoOverlay}
              onToggleSidebarInfo={handleToggleSidebarInfo}
              onCloseSidebarInfo={handleCloseSidebarInfo}
            />
          </MessageProvider>
        </ConversationsProvider>
      </ChannelSettingsProvider>
    </ChatEventProvider>
  )
}

interface GroupChatPageMainProps {
  groupChannelChat: GroupChannelChat
  isSidebarInfoOpen: boolean
  isSidebarInfoOverlay: boolean
  onToggleSidebarInfo: () => void
  onCloseSidebarInfo: () => void
}

function GroupChatPageMain({
  groupChannelChat,
  isSidebarInfoOpen,
  isSidebarInfoOverlay,
  onToggleSidebarInfo,
  onCloseSidebarInfo,
}: GroupChatPageMainProps) {
  const router = useRouter()
  const { setHeaderContent } = useHeader()
  const conversationsContext = useConversationsContext()
  const groupChannelChats = useGroupChannelChats()
  const { selectedConversation, selectedId, isLoading, handleSync } = useConversationsContext()
  const [isConversationSidebarOpen, setIsConversationSidebarOpen] = useState(false)
  const hasUserAdjustedConversationSidebarRef = useRef(false)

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
    () => (channelId: string) => router.push(`/multi-chat/${channelId}`),
    [router],
  )

  // Auto-open conversation sidebar on mobile if no conversation selected
  // Auto-close when conversation is selected
  useEffect(() => {
    if (typeof window === "undefined") return
    const isMobile = window.innerWidth < 1024

    if (isMobile && !hasUserAdjustedConversationSidebarRef.current) {
      if (!selectedId) {
        // No conversation selected - show sidebar
        setIsConversationSidebarOpen(true)
      } else {
        // Conversation selected - hide sidebar
        setIsConversationSidebarOpen(false)
      }
    }
  }, [selectedId])

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full flex text-sm relative">
      {/* Mobile overlay */}
      {isConversationSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/35 backdrop-blur-[1px] z-[100] lg:hidden"
          onClick={() => {
            hasUserAdjustedConversationSidebarRef.current = true
            setIsConversationSidebarOpen(false)
          }}
        />
      )}

      <div
        className={clsx(
          "fixed z-[101] lg:relative top-[var(--header-height)] lg:top-0 left-0 h-[calc(100vh-var(--header-height))] lg:h-full w-[85vw] max-w-[380px] lg:w-auto z-[101] lg:z-auto",
          "bg-white border-r border-line transition-transform duration-300 ease-in-out",
          isConversationSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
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
      </div>

      <main className="flex-1 flex flex-col h-full min-h-full overflow-hidden min-w-0">
        <ChatMessageHeader
          conversation={selectedConversation}
          onToggleSidebarInfo={onToggleSidebarInfo}
          isSidebarInfoOpen={isSidebarInfoOpen}
          isSidebarInfoOverlay={isSidebarInfoOverlay}
          onOpenConversationSidebar={() => {
            hasUserAdjustedConversationSidebarRef.current = true
            setIsConversationSidebarOpen(true)
          }}
        />
        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={selectedConversation?.channelId}
          channelMetadata={groupChannelChat.channelMetadata}
        />
      </main>

      <ConversationSidebarInfo
        conversation={selectedConversation}
        loading={isLoading}
        onSync={handleSync}
        isOpen={isSidebarInfoOpen}
        onClose={onCloseSidebarInfo}
        isOverlay={isSidebarInfoOverlay}
      />
    </div>
  )
}
