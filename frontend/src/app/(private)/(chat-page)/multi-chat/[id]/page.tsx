"use client"

import { ChatEventProvider } from "@/context/ChatEventContext"
import { MessageProvider } from "@/context/MessageContext"
import { Channel } from "@/features/channel/types"
import { getGroupDetail } from "@/features/group-channel-chat/services/group-channel-chat.service"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { use, useCallback, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useGroupChannelChats } from "@/context/GroupChannelChatContext"
import { useGroupConversationInfiniteQuery } from "@/hooks/queries/useConversationQuery"
import { ChatPageProvider, useChatPageContext } from "@/context/ChatPageContext"
import { useChatData } from "@/hooks/useChatData"
import { useConversationList } from "@/hooks/useConversationList"
import { useConversationSearch } from "@/hooks/useConversationSearch"
import { useConversationTagsFilter } from "@/hooks/useConversationTagsFilter"
import { AvatarGroupChannelChatCompact } from "@/components/common/AvatarGroupList"
import ChatMessage from "@/components/common/chat/ChatMessage"
import ChatMessageHeader from "@/components/common/chat/ChatMessagesHeader"
import ConversationInfoSidebar from "@/components/common/chat/ConversationInfoSidebar"
import { ConversationListSidebar } from "@/components/common/chat/ConversationListSidebar"
import { TimePreset } from "@/components/common/conversation-time-filter/types"
import GroupChannelChatDropdown from "@/components/common/chat/GroupChannelChatDropdown"
import { markConversationAsRead } from "@/features/facebook/services/facebook-conversation-service"
import { FacebookConversation } from "@/features/facebook/types"
import { doesConversationMatchFilters } from "@/lib/shared/utils/conversation-filter-utils"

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
      <MessageProvider>
        <GroupChatPageContent groupChannelChat={groupChannelChat} />
      </MessageProvider>
    </ChatEventProvider>
  )
}

function GroupChatPageContent({ groupChannelChat }: { groupChannelChat: GroupChannelChat }) {
  const channelIds = groupChannelChat.channels?.map((c) => c.id) || []

  return (
    <ChatPageProvider channelIds={channelIds}>
      <GroupChatPageMain groupChannelChat={groupChannelChat} />
    </ChatPageProvider>
  )
}

function GroupChatPageMain({ groupChannelChat }: { groupChannelChat: GroupChannelChat }) {
  const router = useRouter()
  const groupChannelChats = useGroupChannelChats()

  // 🎯 ChatPageContext: Quản lý state cho conversations, tags
  // Cung cấp: conversations list, selected conversation, loading states, và các methods update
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

  // 🔍 Search & Tags filter functionality
  const [searchValue, setSearchValue] = useState("")
  const { search, handleSearchChange, handleSearch } = useConversationSearch({
    onSearchChange: setSearchValue,
  })

  // 🏷️ useConversationTagsFilter: Quản lý filter theo tags với localStorage
  // Returns: selectedTagIds (cho API filter), handleTagsChange
  const { selectedTagIds, handleTagsChange } = useConversationTagsFilter({ allTags })

  // 📧 Filter states
  const [filterUnread, setFilterUnread] = useState(false)
  const [filterHasPhone, setFilterHasPhone] = useState<boolean | undefined>(undefined)
  const [filterReadByMe, setFilterReadByMe] = useState(false)

  // 📅 Time filter states
  const [timePreset, setTimePreset] = useState<TimePreset>(null)
  const [timeFrom, setTimeFrom] = useState<Date | null>(null)
  const [timeTo, setTimeTo] = useState<Date | null>(null)

  // Reset selectedId khi filters/search thay đổi để reload message từ đầu
  const selectedTagIdsKey = selectedTagIds.join(",")
  useEffect(() => {
    setSelectedId(undefined)
  }, [
    searchValue,
    selectedTagIdsKey,
    filterUnread,
    filterHasPhone,
    filterReadByMe,
    timeFrom,
    timeTo,
    setSelectedId,
  ])

  // 📋 Channel data - stable để tránh re-render không cần thiết
  const groupIds = useMemo(
    () => groupChannelChat.channels.map((c) => c.id),
    [groupChannelChat.channels],
  )
  // const channelMetadata: Record<number, Channel> = useMemo(() => {
  //   groupChannelChat.channels.forEach((c) => channelMetadata[c.id] = c)
  //   return channelMetadata
  // }, [groupChannelChat.channels])

  // 📡 useGroupConversationInfiniteQuery: Fetch conversations với infinite scroll
  // Tự động refetch khi search hoặc tagIds hoặc filters thay đổi
  const {
    data: conversationsData,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useGroupConversationInfiniteQuery({
    groupIds: groupIds,
    limit: 50,
    page: 1,
    search: searchValue,
    tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
    unread: filterUnread || undefined,
    hasPhone: filterHasPhone,
    readByMe: filterReadByMe || undefined,
    fromDate: timeFrom || undefined,
    toDate: timeTo || undefined,
  })

  // 📜 useConversationList: Merge data từ React Query vào state + infinite scroll handler
  // Logic: Replace data khi search, Merge data khi load more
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
      (timeTo?.getTime() || ""), // Dependency
  })

  // Filter handlers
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

  // 💬 useChatData: Subscribe socket events + Sync method
  // Subscribe: new message, conversation update, tag assigned/unassigned
  // Returns: handleSync (sync từ Facebook)
  const { handleSync } = useChatData({
    selectedId,
    updateConversation: handleConversationUpdate,
    setLoading,
    assignTagToConversation,
    unassignTagFromConversation,
  })

  // Handler: Chọn conversation + đánh dấu đã đọc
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

  // Handler: Chuyển sang group khác
  const handleChannelChange = useMemo(
    () => (channelId: number) => router.push(`/multi-chat/${channelId}`),
    [router],
  )

  return (
    <div className="h-[calc(100vh-var(--header-height))] w-full flex text-sm">
      <ConversationListSidebar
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
        channelMetadata={groupChannelChat.channelMetadata}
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
          channelId={selectedConversation?.channelId}
          channelMetadata={groupChannelChat.channelMetadata}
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
