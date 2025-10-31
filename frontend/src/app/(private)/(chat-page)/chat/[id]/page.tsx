"use client"

import { getChannelById } from "@/features/channel/services/channel-service"
import { Channel } from "@/features/channel/types"
import { use, useCallback, useEffect, useMemo, useState } from "react"
import { ChatEventProvider } from "@/context/ChatEventContext"
import { MessageProvider } from "@/context/MessageContext"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { useChannels } from "@/context/ChannelContext"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"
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
import { FacebookConversation } from "@/features/facebook/types"
import { doesConversationMatchFilters } from "@/lib/shared/utils/conversation-filter-utils"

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
  return (
    <ChatPageProvider channelIds={[channel.id]}>
      <ChatPageMain channel={channel} />
    </ChatPageProvider>
  )
}

function ChatPageMain({ channel }: { channel: Channel }) {
  const router = useRouter()
  const channels = useChannels()

  // Create channelMetadata for accessing token per conversation
  const channelMetadata: Record<number, Channel> = useMemo(() => {
    return { [channel.id]: channel }
  }, [channel])

  const {
    conversations,
    selectedConversation,
    selectedId,
    loading,
    allTags,
    setConversations,
    setSelectedId,
    updateConversation,
    setLoading,
    assignTagToConversation,
    unassignTagFromConversation,
  } = useChatPageContext()

  // Search & Tags filter functionality
  const [searchValue, setSearchValue] = useState("")
  const { search, handleSearchChange, handleSearch } = useConversationSearch({
    onSearchChange: setSearchValue,
  })
  const { selectedTagIds, handleTagsChange } = useConversationTagsFilter({ allTags })

  // Filter states
  const [filterUnread, setFilterUnread] = useState(false)
  const [filterHasPhone, setFilterHasPhone] = useState<boolean | undefined>(undefined)
  const [filterReadByMe, setFilterReadByMe] = useState(false)

  // Time filter states
  const [timePreset, setTimePreset] = useState<TimePreset>(null)
  const [timeFrom, setTimeFrom] = useState<Date | null>(null)
  const [timeTo, setTimeTo] = useState<Date | null>(null)

  // Reset selectedId khi filters/search thay đổi để reload message từ đầu
  const selectedTagIdsKey = selectedTagIds.join(",")
  useEffect(() => {
    setSelectedId(undefined)
  }, [searchValue, selectedTagIdsKey, filterUnread, filterHasPhone, filterReadByMe, timeFrom, timeTo, setSelectedId])

  const {
    data: conversationsData,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useConversationInfiniteQuery({
    channelId: channel.id,
    limit: 50,
    page: 1,
    search: searchValue,
    tags: selectedTagIds.length > 0 ? selectedTagIds : undefined,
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
      searchValue +
      selectedTagIds.join(",") +
      String(filterUnread) +
      String(filterHasPhone) +
      String(filterReadByMe) +
      String(timePreset) +
      (timeFrom?.getTime() || "") +
      (timeTo?.getTime() || ""), // Include all filters
  })

  // Wrapper function để check filters trước khi insert conversation mới từ socket
  // Nếu conversation đã tồn tại → update như bình thường (không check filter)
  // Nếu conversation mới → chỉ insert nếu match với filters hiện tại
  const handleConversationUpdate = useCallback(
    (conversation: FacebookConversation) => {
      // Check xem conversation đã tồn tại trong list chưa
      const conversationExists = conversations.some((c) => c.id === conversation.id)

      // Nếu conversation đã tồn tại → update như bình thường (không check filter)
      if (conversationExists) {
        updateConversation(conversation)
        return
      }

      // Conversation mới → chỉ insert nếu match với filters hiện tại
      const matchesFilters = doesConversationMatchFilters(conversation, {
        searchValue,
        selectedTagIds,
        filterUnread,
        filterHasPhone,
        filterReadByMe,
        timeFrom,
        timeTo,
      })

      if (matchesFilters) {
        updateConversation(conversation)
      }
    },
    [
      conversations,
      searchValue,
      selectedTagIds,
      filterUnread,
      filterHasPhone,
      filterReadByMe,
      timeFrom,
      timeTo,
      updateConversation,
    ],
  )

  const { handleSync } = useChatData({
    selectedId,
    updateConversation: handleConversationUpdate,
    setLoading,
    assignTagToConversation,
    unassignTagFromConversation,
  })

  const handleSelectConversation = useCallback(
    async (id: number, metadata: any) => {
      setSelectedId(id)

      // Đánh dấu conversation đã đọc khi user mở hộp thoại
      try {
        const updatedConv = await markConversationAsRead(id)
        // Cập nhật local state để UI reflect ngay, KHÔNG sort lại vì user đang xem conversation này
        // Sort sẽ được thực hiện tự động khi user chuyển sang conversation khác (useEffect trong ChatPageContext)
        // Lưu profilePictureUrl từ metadata để tái sử dụng
        updateConversation(
          { ...updatedConv, profilePictureUrl: metadata.profilePictureUrl },
          { skipSort: true },
        )
      } catch (error) {
        console.error("Failed to mark conversation as read:", error)
      }
    },
    [setSelectedId, updateConversation],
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
        conversations={conversations}
        selectedId={selectedId}
        onSelect={handleSelectConversation}
        isFetchingNextPage={isFetchingNextPage}
        hasNextPage={hasNextPage}
        onLoadMore={handleLoadMore}
        searchValue={search}
        onSearchChange={handleSearchChange}
        onSearch={handleSearch}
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
          channelMetadata={channelMetadata}
        />
      </main>

      <ConversationInfoSidebar
        conversation={selectedConversation}
        loading={loading}
        onSync={handleSync}
      />
    </div>
  )
}
