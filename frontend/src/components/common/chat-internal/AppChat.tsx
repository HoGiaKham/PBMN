"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { createPortal } from "react-dom"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import clsx from "clsx"
import { LuMessageSquare as MessageSquare, LuX as Close } from "react-icons/lu"
import RoomList from "./RoomList"
import RoomChat from "./RoomChat"
import { ChatInternalProvider, useChatInternal } from "./ChatInternalContext"
import type {
  ChatMemberSummary,
  ConversationListItem,
} from "@/features/chat-internal/types/chat-internal.types"
import CreateGroupModal from "./CreateGroupModal"
import { showToast } from "@/components/common/ToastMessage"
import { HiOutlineChatBubbleBottomCenterText } from "react-icons/hi2"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

function resolveRoomTitle(conversation: ConversationListItem | undefined, currentUserId?: string) {
  if (!conversation) return "Phòng chat"
  const { room } = conversation
  if (room.name) return room.name
  const participantNames = room.participants
    .filter((participant) => participant.userId !== currentUserId)
    .map((participant) => participant.user?.fullName || participant.user?.username)
    .filter(Boolean)
  return participantNames.length ? participantNames.join(", ") : "Phòng chat"
}

function ChatLauncher() {
  const { currentUser } = useAuthStore()
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<ChatMemberSummary[]>([])
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false)
  const [groupName, setGroupName] = useState("")
  const [selectedGroupMemberIds, setSelectedGroupMemberIds] = useState<string[]>([])
  const [isAddingMembers, setIsAddingMembers] = useState(false)
  const [memberIdsToAdd, setMemberIdsToAdd] = useState<string[]>([])
  const [groupMembers, setGroupMembers] = useState<ChatMemberSummary[]>([])
  const [groupSearchTerm, setGroupSearchTerm] = useState("")
  const [isLoadingGroupMembers, setIsLoadingGroupMembers] = useState(false)

  const {
    conversations,
    conversationsLoading,
    conversationsError,
    selectedRoomId,
    setSelectedRoomId,
    activeConversation,
    searchMembers,
    createDirect,
    createGroup,
    addParticipants,
    removeParticipants,
    lastIncomingMessage,
  } = useChatInternal()

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (selectedRoomId) {
          setSelectedRoomId(null)
        } else {
          setOpen(false)
        }
      }
    }
    document.addEventListener("keydown", handleEsc)
    return () => document.removeEventListener("keydown", handleEsc)
  }, [selectedRoomId, setSelectedRoomId])

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, item) => sum + (item.unreadCount ?? 0), 0),
    [conversations],
  )

  useEffect(() => {
    const keyword = searchTerm.trim()
    if (!keyword) {
      setSearchResults([])
      return
    }

    const timeout = setTimeout(async () => {
      setIsSearching(true)
      try {
        const results = await searchMembers({ keyword })
        setSearchResults(results)
      } catch (error) {
        console.error(error)
      } finally {
        setIsSearching(false)
      }
    }, 300)

    return () => clearTimeout(timeout)
  }, [searchTerm, searchMembers])

  const handleToggle = () => {
    setOpen((prev) => !prev)
    if (open) {
      setSelectedRoomId(null)
    }
  }

  const handleClose = () => {
    if (selectedRoomId) {
      setSelectedRoomId(null)
    } else {
      setOpen(false)
    }
    resetGroupStates()
  }

  const resetGroupStates = () => {
    setShowCreateGroupModal(false)
    setGroupName("")
    setSelectedGroupMemberIds([])
    setIsAddingMembers(false)
    setMemberIdsToAdd([])
    setGroupSearchTerm("")
    setGroupMembers([])
    setIsLoadingGroupMembers(false)
  }

  const isGroupConversation = activeConversation?.room.type === "GROUP"

  const toggleAddMembers = () => {
    const next = !isAddingMembers
    setIsAddingMembers(next)
    if (!next) {
      setMemberIdsToAdd([])
    }
    setShowCreateGroupModal(false)
    setGroupName("")
    setSelectedGroupMemberIds([])
  }

  const handleToggleGroupMember = (id: string) => {
    setSelectedGroupMemberIds((prev) =>
      prev.includes(id) ? prev.filter((memberId) => memberId !== id) : [...prev, id],
    )
  }

  const handleSelectMember = useCallback(
    async (member: ChatMemberSummary) => {
      try {
        if (isAddingMembers && isGroupConversation && activeConversation) {
          setMemberIdsToAdd((prev) =>
            prev.includes(member.id) ? prev.filter((id) => id !== member.id) : [...prev, member.id],
          )
          return
        }
        const conversation = await createDirect({ recipientId: member.id })
        setSearchTerm("")
        setSearchResults([])
        resetGroupStates()
        if (conversation?.room?.id) {
          setSelectedRoomId(conversation.room.id)
        }
      } catch (error) {
        console.error(error)
      }
    },
    [activeConversation, createDirect, isAddingMembers, isGroupConversation, setSelectedRoomId],
  )

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      alert("Vui lòng nhập tên nhóm")
      return
    }
    if (!selectedGroupMemberIds.length) {
      alert("Vui lòng chọn ít nhất một thành viên")
      return
    }
    try {
      await createGroup({
        name: groupName.trim(),
        memberIds: selectedGroupMemberIds,
        joinCurrentUser: true,
      })
      setGroupName("")
      setSelectedGroupMemberIds([])
      setShowCreateGroupModal(false)
      setSearchTerm("")
      setSearchResults([])
      setGroupSearchTerm("")
      setGroupMembers([])
    } catch (error) {
      console.error(error)
    }
  }

  const handleAddMembers = async () => {
    if (!activeConversation) return
    if (!memberIdsToAdd.length) {
      alert("Vui lòng chọn thành viên cần thêm")
      return
    }
    try {
      await addParticipants(activeConversation.room.id, memberIdsToAdd)
      setMemberIdsToAdd([])
      setIsAddingMembers(false)
      setSearchTerm("")
      setSearchResults([])
    } catch (error) {
      console.error(error)
    }
  }

  const handleRemoveMember = async (userId: string) => {
    if (!activeConversation) return
    try {
      await removeParticipants(activeConversation.room.id, [userId])
    } catch (error) {
      console.error(error)
    }
  }

  useEffect(() => {
    if (!showCreateGroupModal) return
    let isCancelled = false
    setIsLoadingGroupMembers(true)
    ;(async () => {
      try {
        const results = await searchMembers(
          groupSearchTerm.trim() ? { keyword: groupSearchTerm.trim() } : undefined,
        )
        if (!isCancelled) {
          setGroupMembers(results)
        }
      } catch (error) {
        if (!isCancelled) {
          console.error(error)
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingGroupMembers(false)
        }
      }
    })()
    return () => {
      isCancelled = true
    }
  }, [showCreateGroupModal, groupSearchTerm, searchMembers])

  useEffect(() => {
    if (!lastIncomingMessage) return
    if (activeConversation?.room.id === lastIncomingMessage.roomId) return
    const sourceConversation = conversations.find(
      (conversation) => conversation.room.id === lastIncomingMessage.roomId,
    )
    if (!sourceConversation) return
    const senderName =
      sourceConversation.room.participants.find(
        (participant) => participant.userId === lastIncomingMessage.senderId,
      )?.user?.fullName ||
      sourceConversation.room.participants.find(
        (participant) => participant.userId === lastIncomingMessage.senderId,
      )?.user?.username ||
      "Thành viên"

    showToast({
      status: "new_message",
      title: sourceConversation.room.name || resolveRoomTitle(sourceConversation, currentUser?.id),
      content: `${senderName}: ${lastIncomingMessage.content}`,
      duration: 4000,
    })
  }, [activeConversation, lastIncomingMessage, conversations, currentUser?.id])

  return (
    <>
      <button
        onClick={handleToggle}
        className={clsx(
          "relative w-[38px] h-[38px] rounded-df flex bg-slate-100 items-center justify-center text-slate-700",
          "hover:bg-slate-100 transition-colors duration-200",
        )}
      >
        <HiOutlineChatBubbleBottomCenterText size={22} />
        {unreadTotal > 0 && (
          <span className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 bg-danger text-white text-[11px] font-semibold rounded-full px-[5px] py-[1px]">
            {unreadTotal}
          </span>
        )}
      </button>

      {mounted &&
        createPortal(
          <>
            {/* Overlay - tách riêng để luôn có fade-in */}
            <MiniPresence isOpen={open}>
              {({ state, onTransitionEnd }) => (
                <div
                  className={clsx(
                    "presence-fade motion-item fixed inset-0 bg-black z-[200] cursor-pointer",
                    {
                      "presence-fade--enter": state === "enter",
                      "presence-fade--exit": state === "exit",
                    },
                  )}
                  style={{ opacity: state === "enter" ? 0.4 : 0 }}
                  onTransitionEnd={onTransitionEnd}
                  onClick={handleClose}
                />
              )}
            </MiniPresence>

            {/* Panel */}
            <MiniPresence isOpen={open} initialOpen={false}>
              {({ state, onTransitionEnd }) => (
                <div
                  className={clsx(
                    "presence-slide-right motion-item fixed top-0 right-0 w-full max-w-[500px] h-full bg-white border-l border-line shadow-xl z-[201] flex flex-col",
                    {
                      "presence-slide-right--enter": state === "enter",
                      "presence-slide-right--exit": state === "exit",
                    },
                  )}
                  onTransitionEnd={onTransitionEnd}
                >
                  <div className="flex items-center justify-between px-4 py-3 border-b border-line">
                    <div className="flex items-center gap-2">
                      <MessageSquare size={20} className="text-slate-700" />
                      <h2 className="text-[0.95rem] font-bold text-slate-800">
                        {resolveRoomTitle(activeConversation, currentUser?.id)}
                      </h2>
                    </div>
                    <button
                      onClick={handleClose}
                      className="p-1.5 hover:bg-slate-100 rounded-full transition-colors"
                    >
                      <Close size={18} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-hidden">
                    {selectedRoomId && activeConversation ? (
                      <RoomChat
                        conversation={activeConversation}
                        onBack={() => setSelectedRoomId(null)}
                      />
                    ) : (
                      <div className="flex flex-col h-full">
                        <div className="px-4 py-2 border-b border-line">
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Tìm đồng nghiệp để bắt đầu trò chuyện…"
                            className="w-full border border-line rounded-md px-3 py-2 text-sm focus:outline-primary"
                          />
                          {searchTerm && (
                            <div className="mt-2 max-h-48 overflow-y-auto border border-line rounded-md divide-y divide-line">
                              {isSearching && (
                                <div className="px-3 py-2 text-xs text-gray-400">
                                  Đang tìm kiếm…
                                </div>
                              )}
                              {!isSearching && searchResults.length === 0 && (
                                <div className="px-3 py-2 text-xs text-gray-400">
                                  Không tìm thấy nhân viên phù hợp
                                </div>
                              )}
                              {searchResults.map((member) => {
                                const selectedToAdd =
                                  isAddingMembers && memberIdsToAdd.includes(member.id)
                                return (
                                  <button
                                    key={member.id}
                                    onClick={() => handleSelectMember(member)}
                                    className={clsx(
                                      "w-full text-left px-3 py-2 text-sm hover:bg-primary-bg/40 transition-colors",
                                      selectedToAdd && "bg-primary-bg/60",
                                    )}
                                  >
                                    <span className="font-medium text-gray-800">
                                      {member.fullName || member.username}
                                    </span>
                                    {member.fullName && (
                                      <span className="ml-2 text-xs text-gray-500">
                                        @{member.username}
                                      </span>
                                    )}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                        <div className="px-4 py-2 flex flex-col gap-3 border-b border-line">
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={() => setShowCreateGroupModal(true)}
                              className={clsx(
                                "px-3 py-1 text-xs rounded-full border",
                                showCreateGroupModal
                                  ? "bg-primary text-white border-primary"
                                  : "border-line",
                              )}
                            >
                              Tạo nhóm mới
                            </button>
                            {isGroupConversation && (
                              <button
                                onClick={toggleAddMembers}
                                className={clsx(
                                  "px-3 py-1 text-xs rounded-full border",
                                  isAddingMembers
                                    ? "bg-primary text-white border-primary"
                                    : "border-line",
                                )}
                              >
                                {isAddingMembers ? "Hủy thêm thành viên" : "Thêm thành viên"}
                              </button>
                            )}
                          </div>

                          {isAddingMembers && (
                            <div className="space-y-2">
                              <div className="text-xs text-gray-500">
                                Đã chọn: {memberIdsToAdd.length} thành viên
                              </div>
                              <button
                                onClick={handleAddMembers}
                                className="px-3 py-2 text-sm rounded-md bg-primary text-white hover:bg-primary/90 disabled:bg-gray-200 disabled:text-gray-400"
                                disabled={!memberIdsToAdd.length}
                              >
                                Thêm vào nhóm
                              </button>
                            </div>
                          )}
                        </div>
                        {conversationsError && (
                          <div className="px-4 py-3 text-sm text-danger bg-danger/10">
                            {conversationsError}
                          </div>
                        )}
                        {conversationsLoading && !conversations.length ? (
                          <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
                            Đang tải phòng chat...
                          </div>
                        ) : (
                          <RoomList
                            rooms={conversations}
                            onSelect={(roomId) => setSelectedRoomId(roomId)}
                            activeRoomId={selectedRoomId}
                          />
                        )}
                      </div>
                    )}
                  </div>
                  {isGroupConversation && activeConversation && (
                    <div className="border-t border-line px-4 py-3 space-y-2 text-sm">
                      <div className="font-semibold text-gray-700">Thành viên nhóm</div>
                      <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                        {activeConversation.room.participants.map((participant) => (
                          <div
                            key={participant.id}
                            className="flex items-center justify-between rounded border border-line px-2 py-1"
                          >
                            <span>
                              {participant.user?.fullName ||
                                participant.user?.username ||
                                `ID ${participant.userId}`}
                              {participant.isAdmin && (
                                <span className="ml-2 text-xs text-primary font-semibold">
                                  (Quản trị)
                                </span>
                              )}
                            </span>
                            <button
                              disabled={participant.isAdmin}
                              onClick={() => handleRemoveMember(participant.userId)}
                              className="text-xs text-danger hover:underline disabled:text-gray-300"
                            >
                              Xóa
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </MiniPresence>
          </>,
          document.body,
        )}
      <CreateGroupModal
        open={showCreateGroupModal}
        groupName={groupName}
        onGroupNameChange={setGroupName}
        searchTerm={groupSearchTerm}
        onSearchTermChange={setGroupSearchTerm}
        members={groupMembers}
        selectedIds={selectedGroupMemberIds}
        onToggleMember={handleToggleGroupMember}
        isLoading={isLoadingGroupMembers}
        onSubmit={handleCreateGroup}
        onClose={resetGroupStates}
      />
    </>
  )
}

export default function AppChatRooms() {
  return (
    <ChatInternalProvider>
      <ChatLauncher />
    </ChatInternalProvider>
  )
}
