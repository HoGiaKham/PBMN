"use client"

import ChatMessage from "@/components/common/chat/chat-section/ChatMessage"
import ChatMessageHeader from "@/components/common/chat/chat-section/ChatMessagesHeader"
import ConversationSidebarInfo from "@/components/common/chat/conversation-sidebar-info/ConversationSidebarInfo"
import { ConversationSidebar } from "@/components/common/chat/conversation-sidebar/ConversationSidebar"
import ChannelDropdown from "@/components/common/chat/shared/ChannelDropdown"
import ChatHeaderFilters from "@/components/common/chat/conversation-filter/ChatHeaderFilters"
import ChatPageSkeleton from "@/components/common/chat/shared/ChatPageSkeleton"
import { useChannels } from "@/context/ChannelContext"
import { ChannelSettingsProvider } from "@/context/ChannelSettingsContext"
import { ChatEventProvider } from "@/context/ChatEventContext"
import { ConversationsProvider, useConversationsContext } from "@/context/ConversationsContext"
import { useHeader } from "@/context/HeaderContext"
import { MessageProvider } from "@/context/MessageContext"
import { getChannelById } from "@/features/channel/services/channel-service"
import type { Channel } from "@/features/channel/types"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
import clsx from "clsx"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

const SIDEBAR_OVERLAY_BREAKPOINT = 1100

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

  const channelIds = useMemo(() => (channel ? [String(channel.id)] : []), [channel])

  if (!channel) return <ChatPageSkeleton />

  return (
    <ChatEventProvider channelIds={channelIds}>
      <ChannelSettingsProvider channelIds={channelIds}>
        <ConversationsProvider id={channel.id} type="channel">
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
  const { selectedConversation, selectedId, isLoading, handleSync } = conversationsContext
  const { setHeaderContent } = useHeader()
  const [isOpenSidebarInfo, setIsOpenSidebarInfo] = useState(true)
  const [isSidebarInfoOverlay, setIsSidebarInfoOverlay] = useState(false)
  const [isConversationSidebarOpen, setIsConversationSidebarOpen] = useState(false)
  const hasUserAdjustedSidebarRef = useRef(false)
  const hasUserAdjustedConversationSidebarRef = useRef(false)

  const channelMetadata: Record<string, Channel> = useMemo(() => {
    return { [String(channel.id)]: channel }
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

  useLayoutEffect(() => {
    if (typeof window === "undefined") return

    const updateSidebarMode = () => {
      const isOverlay = window.innerWidth <= SIDEBAR_OVERLAY_BREAKPOINT

      setIsSidebarInfoOverlay(isOverlay)

      if (!hasUserAdjustedSidebarRef.current) {
        setIsOpenSidebarInfo(!isOverlay)
      }
    }

    updateSidebarMode()
    window.addEventListener("resize", updateSidebarMode)
    return () => window.removeEventListener("resize", updateSidebarMode)
  }, [])

  const handleToggleSidebarInfo = useCallback(() => {
    hasUserAdjustedSidebarRef.current = true
    setIsOpenSidebarInfo((prev) => !prev)
  }, [])

  const handleCloseSidebarInfo = useCallback(() => {
    hasUserAdjustedSidebarRef.current = true
    setIsOpenSidebarInfo(false)
  }, [])

  const handleChannelChange = useCallback(
    (channelId: string) => {
      router.push(`/chat/${channelId}`)
    },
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
          "fixed lg:relative top-[var(--header-height)] lg:top-0 left-0 h-[calc(100vh-var(--header-height))] lg:h-full w-[85vw] max-w-[380px] lg:w-auto z-[101] lg:z-auto",
          "bg-white border-r border-line transition-transform duration-300 ease-in-out",
          isConversationSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        )}
      >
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
      </div>

      <main className="flex-1 flex flex-col h-full min-h-full overflow-hidden min-w-0">
        <ChatMessageHeader
          conversation={selectedConversation}
          onToggleSidebarInfo={handleToggleSidebarInfo}
          isSidebarInfoOpen={isOpenSidebarInfo}
          isSidebarInfoOverlay={isSidebarInfoOverlay}
          onOpenConversationSidebar={() => {
            hasUserAdjustedConversationSidebarRef.current = true
            setIsConversationSidebarOpen(true)
          }}
        />
        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={String(channel.id)}
          channelMetadata={channelMetadata}
        />
      </main>

      <ConversationSidebarInfo
        conversation={selectedConversation}
        loading={isLoading}
        onSync={handleSync}
        isOpen={isOpenSidebarInfo}
        onClose={handleCloseSidebarInfo}
        isOverlay={isSidebarInfoOverlay}
      />
    </div>
  )
}
