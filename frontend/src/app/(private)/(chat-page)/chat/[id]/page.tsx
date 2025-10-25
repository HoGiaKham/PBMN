"use client"

import { getChannelById } from "@/features/channel/services/channel-service"
import { Channel } from "@/features/channel/types"
import { use, useCallback, useEffect, useMemo, useState } from "react"
import { ChatEventProvider } from "@/context/ChatEventContext"
import { MessageProvider } from "@/context/MessageContext"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { useChannels } from "@/context/ChannelContext"
import { getFacebookPictureUrl } from "@/lib/utils/facebook"
import { useConversationInfiniteQuery } from "@/hooks/queries/useConversationQuery"
import { ChatPageProvider, useChatPageContext } from "@/context/ChatPageContext"
import { useChatData } from "@/hooks/useChatData"
import { useConversationList } from "@/hooks/useConversationList"
import { useConversationSearch } from "@/hooks/useConversationSearch"
import { useConversationTagsFilter } from "@/hooks/useConversationTagsFilter"
import ChatMessage from "@/components/common/chat/ChatMessage"
import ChatMessageHeader from "@/components/common/chat/ChatMessagesHeader"
import ConversationInfoSidebar from "@/components/common/chat/ConversationInfoSidebar"
import { ConversationListSidebar } from "@/components/common/chat/ConversationListSidebar"
import { TimePreset } from "@/components/common/conversation-time-filter/types"
import ChannelDropdown from "@/components/common/chat/ChannelDropdown"
import { markConversationAsRead } from "@/features/facebook/services/facebook-conversation-service"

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
      <MessageProvider>
        <ChatPageContent channel={channel} />
      </MessageProvider>
    </ChatEventProvider>
  )
}

function ChatPageContent({ channel }: { channel: Channel }) {
  const searchParams = useSearchParams()
  const selectedId = Number(searchParams.get("conversationId")) || undefined

  return (
    <ChatPageProvider selectedId={selectedId}>
      <ChatPageMain channel={channel} />
    </ChatPageProvider>
  )
}

function ChatPageMain({ channel }: { channel: Channel }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const selectedId = Number(searchParams.get("conversationId")) || undefined
  const channels = useChannels()

  // Create channelMetadata for accessing token per conversation
  const channelMetadata = useMemo(() => {
    return { [channel.id]: channel }
  }, [channel])

  const {
    filteredConversations,
    selectedConversation,
    loading,
    allTags,
    setConversations,
    setSearchTerm,
    updateConversation,
    setMessages,
    addMessage,
    setLoadingMessages,
    setLoading,
    assignTagToConversation,
    unassignTagFromConversation,
  } = useChatPageContext()

  // Search & Tags filter functionality
  const { search, debouncedSearch, handleSearchChange } = useConversationSearch()
  const { selectedTagIds, handleTagsChange } = useConversationTagsFilter({ allTags })

  // Sync search term với context để filter UI
  useEffect(() => {
    setSearchTerm(debouncedSearch)
  }, [debouncedSearch, setSearchTerm])

  // Filter states
  const [filterUnread, setFilterUnread] = useState(false)
  const [filterHasPhone, setFilterHasPhone] = useState<boolean | undefined>(undefined)
  const [filterReadByMe, setFilterReadByMe] = useState(false)
  
  // Time filter states
  const [timePreset, setTimePreset] = useState<TimePreset>(null)
  const [timeFrom, setTimeFrom] = useState<Date | null>(null)
  const [timeTo, setTimeTo] = useState<Date | null>(null)

  const {
    data: conversationsData,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useConversationInfiniteQuery({
    channelId: channel.id,
    limit: 50,
    page: 1,
    search: debouncedSearch,
    tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
    unread: filterUnread || undefined,
    hasPhone: filterHasPhone,
    readByMe: filterReadByMe || undefined,
    fromDate: timeFrom || undefined,
    toDate: timeTo || undefined,
  })

  const { handleLoadMore } = useConversationList({
    conversationsData,
    setConversations,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    searchValue:
      debouncedSearch +
      selectedTagIds.join(",") +
      String(filterUnread) +
      String(filterHasPhone) +
      String(filterReadByMe) +
      String(timePreset) +
      (timeFrom?.getTime() || "") +
      (timeTo?.getTime() || ""), // Include all filters
  })

  const { handleSync, handleReload } = useChatData({
    selectedId,
    setMessages,
    addMessage,
    updateConversation,
    setLoadingMessages,
    setLoading,
    assignTagToConversation,
    unassignTagFromConversation,
  })

  const handleSelectConversation = useCallback(
    async (id: number, metadata: any) => {
      router.replace(`?conversationId=${id}`)

      // Đánh dấu conversation đã đọc khi user mở hộp thoại
      try {
        const updatedConv = await markConversationAsRead(id)
        // Cập nhật local state để UI reflect ngay
        updateConversation({ ...updatedConv, profilePicUrl: metadata.profilePicUrl })
      } catch (error) {
        console.error("Failed to mark conversation as read:", error)
      }
    },
    [router, updateConversation],
  )

  const handleChannelChange = useMemo(
    () => (channelId: number) => router.push(`/chat/${channelId}`),
    [router],
  )

  const handleFilterUnread = useCallback(() => {
    setFilterUnread((prev) => !prev)
  }, [])

  const handleFilterHasPhone = useCallback(() => {
    setFilterHasPhone((prev) => (prev === true ? undefined : true))
  }, [])

  const handleFilterNoPhone = useCallback(() => {
    setFilterHasPhone((prev) => (prev === false ? undefined : false))
  }, [])

  const handleFilterReadByMe = useCallback(() => {
    setFilterReadByMe((prev) => !prev)
  }, [])

  const handleTimeRangeChange = useCallback(
    (preset: TimePreset, from: Date | null, to: Date | null) => {
      setTimePreset(preset)
      setTimeFrom(from)
      setTimeTo(to)
    },
    [],
  )

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full flex text-sm">
      <ConversationListSidebar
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
        conversations={filteredConversations}
        selectedId={selectedId}
        onSelect={handleSelectConversation}
        isFetchingNextPage={isFetchingNextPage}
        hasNextPage={hasNextPage}
        onLoadMore={handleLoadMore}
        searchValue={search}
        onSearchChange={handleSearchChange}
        allTags={allTags}
        selectedTagIds={selectedTagIds}
        onTagsChange={handleTagsChange}
        selectedTimePreset={timePreset}
        selectedTimeFrom={timeFrom}
        selectedTimeTo={timeTo}
        onTimeRangeChange={handleTimeRangeChange}
        channelMetadata={channelMetadata}
        isFilterUnread={filterUnread}
        filterHasPhone={filterHasPhone}
        isFilterReadByMe={filterReadByMe}
        onFilterUnread={handleFilterUnread}
        onFilterReadByMe={handleFilterReadByMe}
        onFilterHasPhone={handleFilterHasPhone}
        onFilterNoPhone={handleFilterNoPhone}
      />

      <main className="flex-1 flex flex-col h-full min-h-full overflow-hidden">
        <ChatMessageHeader conversation={selectedConversation} />
        <ChatMessage
          conversationId={selectedId}
          psid={selectedConversation?.psid}
          channelId={channel.id}
          pageId={channel.providerId}
          pageName={channel.providerName}
        />
      </main>

      <ConversationInfoSidebar
        conversation={selectedConversation}
        loading={loading}
        onSync={handleSync}
        onReload={handleReload}
      />
    </div>
  )
}
