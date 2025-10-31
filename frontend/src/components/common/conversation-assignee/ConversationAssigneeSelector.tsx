"use client"

import { useChatPageContext } from "@/context/ChatPageContext"
import { addAssign, removeAssign } from "@/features/facebook/services/facebook-conversation-service"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { useEffect, useRef, useState } from "react"
import { LuUserCheck, LuUserX } from "react-icons/lu"

interface ConversationAssigneeSelectorProps {
  conversationId: number
}

export default function ConversationAssigneeSelector({
  conversationId,
}: ConversationAssigneeSelectorProps) {
  const { selectedConversation, getSettings, updateConversation, conversations } = useChatPageContext()
  const { currentUser } = useAuthStore()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const channelUsers = selectedConversation ? getSettings(selectedConversation.channelId)?.users || [] : []

  // Tìm conversation hiện tại trong list để merge data
  const currentConversation = selectedConversation?.id === conversationId
    ? selectedConversation
    : conversations.find((c) => c.id === conversationId)

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const handleAssignToMe = async () => {
    if (!currentUser?.id) return
    try {
      const response = await addAssign(conversationId, currentUser.id)
      if (response.success) {
        // Update conversation trong state với thông tin assign
        const assignedUser = {
          id: currentUser.id,
          fullName: currentUser.fullName || "",
        }
        const assignedByUser = {
          id: currentUser.id,
          fullName: currentUser.fullName || "",
        }

        // Merge với conversation hiện tại nếu có
        const updatedConversation = currentConversation
          ? {
            ...currentConversation,
            assignedUserId: currentUser.id,
            assignedByUserId: currentUser.id,
            assignedUser,
            assignedByUser,
          }
          : ({
            id: conversationId,
            assignedUserId: currentUser.id,
            assignedByUserId: currentUser.id,
            assignedUser,
            assignedByUser,
          } as any)

        updateConversation(updatedConversation, { skipSort: true })
      }
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to assign conversation:", error)
    }
  }

  const handleAssignToUser = async (userId: number) => {
    if (!currentUser?.id) return
    try {
      const response = await addAssign(conversationId, userId)
      if (response.success) {
        // Tìm user được assign từ channelUsers
        const assignedUserInfo = channelUsers.find((u) => u.id === userId)

        if (assignedUserInfo) {
          const assignedUser = {
            id: assignedUserInfo.id,
            fullName: assignedUserInfo.fullName,
          }
          const assignedByUser = {
            id: currentUser.id,
            fullName: currentUser.fullName || "",
          }

          // Merge với conversation hiện tại nếu có
          const updatedConversation = currentConversation
            ? {
              ...currentConversation,
              assignedUserId: userId,
              assignedByUserId: currentUser.id,
              assignedUser,
              assignedByUser,
            }
            : ({
              id: conversationId,
              assignedUserId: userId,
              assignedByUserId: currentUser.id,
              assignedUser,
              assignedByUser,
            } as any)

          updateConversation(updatedConversation, { skipSort: true })
        }
      }
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to assign conversation:", error)
    }
  }

  const handleUnassign = async () => {
    try {
      const response = await removeAssign(conversationId)
      if (response.success) {
        // Merge với conversation hiện tại nếu có
        const updatedConversation = currentConversation
          ? {
            ...currentConversation,
            assignedUserId: undefined,
            assignedByUserId: undefined,
            assignedUser: undefined,
            assignedByUser: undefined,
          }
          : ({
            id: conversationId,
            assignedUserId: undefined,
            assignedByUserId: undefined,
            assignedUser: undefined,
            assignedByUser: undefined,
          } as any)

        updateConversation(updatedConversation, { skipSort: true })
      }
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to unassign conversation:", error)
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
        title="Phân quyền hội thoại"
      >
        <LuUserCheck size={20} />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute top-full right-0 mb-2 w-[280px] max-w-[90vw] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-3 border-b border-line">
            <div className="text-[0.85rem] font-semibold text-slate-700">Phân quyền hội thoại</div>
          </div>
          <div className="py-2">
            <div className="space-y-1">
              {/* Assign to me */}
              {currentUser?.id && (
                <button
                  type="button"
                  onClick={handleAssignToMe}
                  className="w-full text-left flex items-center gap-3 px-3 py-2 transition-all hover:bg-slate-50 border border-l-0 border-r-0 border-transparent hover:border-slate-200"
                >
                  <LuUserCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-[0.8rem] text-slate-700">Gán cho tôi</span>
                </button>
              )}

              {/* Assign to others */}
              {channelUsers.length > 0 && (
                <>
                  <div className="px-3 py-1 text-[0.75rem] font-semibold text-slate-500 uppercase">
                    Gán cho người khác
                  </div>
                  {channelUsers.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleAssignToUser(user.id)}
                      className="w-full text-left flex items-center gap-3 px-3 py-2 transition-all hover:bg-slate-50 border border-l-0 border-r-0 border-transparent hover:border-slate-200"
                    >
                      <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-[0.7rem] font-semibold text-blue-600">
                          {user.fullName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[0.8rem] text-slate-700">{user.fullName}</span>
                    </button>
                  ))}
                </>
              )}

              {/* Unassign */}
              <div className="border-t border-line mt-2 pt-2">
                <button
                  type="button"
                  onClick={handleUnassign}
                  className="w-full text-left flex items-center gap-3 px-3 py-2 transition-all hover:bg-red-50 border border-l-0 border-r-0 border-transparent hover:border-red-200 text-red-600"
                >
                  <LuUserX className="w-4 h-4" />
                  <span className="text-[0.8rem]">Bỏ gán</span>
                </button>
              </div>

              {channelUsers.length === 0 && !currentUser?.id && (
                <div className="px-3 py-2 text-slate-500 text-center text-[0.75rem]">
                  Không có người dùng nào
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

